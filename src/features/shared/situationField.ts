import { classifyShape } from '../../engine/adjust'
import { concealSnapshot } from '../../engine/conceal'
import { FULL_VIEW, dimmedBy, focusView } from '../../engine/focus'
import { adjustmentFor } from '../../data/adjustments'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { defenderShort } from '../../data/positions'
import type { FieldState } from '../../store/fieldStore'
import { HASH_OPTIONS } from './options'
import { solve } from './solve'

/** Lo que Coberturas y Presentar dibujan de una situación, con la respuesta quitada si está oculta. */
export function situationField(s: FieldState) {
  const { frontId, coverageId, formationId, hash, flipped, adjusted, moves, phase, focus } = s
  const front = FRONTS.find((f) => f.id === frontId)!
  const coverage = COVERAGES.find((c) => c.id === coverageId)!
  const formation = FORMATIONS.find((f) => f.id === formationId)!

  const result = solve(s, moves)
  const concealed = s.hidden && phase === 'pre'
  const shown = result.ok && !concealed ? result.snap : null
  const snap = result.ok ? (concealed ? concealSnapshot(result.snap) : result.snap) : null

  const against = `vs ${formation.name}`
  const withAdjustment = shown?.adjustment ? ', con ajuste' : ''
  const title = concealed ? `${front.name} ${against}` : `${front.name} · ${coverage.name} ${against}${withAdjustment}`
  const moved = snap
    ? [
        ...snap.defense.filter((d) => moves[phase][d.id]).map((d) => defenderShort(d.id, d.pos)),
        ...snap.offense.filter((p) => moves[phase][p.id]).map((p) => p.label || p.id),
      ]
    : []

  return {
    front,
    coverage,
    formation,
    result,
    /** La defensa con sus responsabilidades. null mientras la respuesta está oculta. */
    shown,
    snap,
    concealed,
    /** El ajuste que toca contra esta ofensiva, o por qué no hay. */
    adjustment: snap ? adjustmentFor(coverageId, classifyShape(snap.offense, snap.ball.x)) : { reason: 'Sin defensa que ajustar.' },
    title,
    fieldLabel: `${title}, ${HASH_OPTIONS.find((h) => h.value === hash)!.label}, ${phase === 'pre' ? 'pre-snap' : 'post-snap'}${concealed ? ', respuesta oculta' : ''}`,
    view: snap && (focus === 'S' || focus === 'W') ? focusView(snap, focus) : FULL_VIEW,
    dimmed: snap ? dimmedBy(snap, focus) : undefined,
    /** Nombres de los jugadores movidos en el momento que se está viendo. */
    moved,
    hasMoves: Object.keys(moves.pre).length + Object.keys(moves.post).length > 0,
    /** Zonas que se quedaron solas porque su defensor está en otro lugar. */
    windows: shown && phase === 'post' ? shown.defense.filter((d) => d.window) : [],
    /** Clave de la situación: al cambiar se borra el lápiz. */
    key: [frontId, coverageId, formationId, hash, flipped, adjusted].join('|'),
  }
}
