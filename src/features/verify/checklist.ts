// Lógica pura del modo Verificar: arma la tabla de cada frente + cover y el resumen para el chat.
import { classifyShape } from '../../engine/adjust'
import { alignDefense } from '../../engine/align'
import { ballX } from '../../engine/geometry'
import { placeOffense } from '../../engine/strength'
import type { Adjustment, Coverage, DefenseSnapshot, Formation, Front, Group, RoleKind, ZoneFamily } from '../../engine/types'
import { ADJUSTMENTS, adjustmentFor } from '../../data/adjustments'
import { ASSIGNMENTS } from '../../data/assignments'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS, VERIFY_FORMATION_ID } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { position } from '../../data/positions'
import { comboKey, type ComboNote, type RowCheck, type VerifyFilters, type ViewRef } from '../../store/verifyStore'
import { INITIAL_SITUATION } from '../shared/situation'

export interface ChecklistRow {
  id: string
  name: string
  short: string
  group: Group
  kind: RoleKind
  /** Familia de la zona (color del anillo), si juega zona. */
  family?: ZoneFamily
  roleLabel: string
  alignLabel: string
  depth: number
  hybrid: boolean
  /** Qué le cambia el ajuste. */
  note?: string
  /** Lo que el coach aprueba al marcar ✔. Si cambia, la marca anterior deja de valer. */
  snapshot: string
}

export interface Combo {
  key: string
  title: string
  front: Front
  coverage: Coverage
  /** Si es un ajuste, solo trae a los que mueve. */
  adjustment?: Adjustment
  rows: ChecklistRow[]
  error?: string
}

export type RowState = 'pending' | 'ok' | 'fix' | 'changed'

const formatDepth = (y: number) => `${Number(y.toFixed(1))} yd`

function rowsOf(snap: DefenseSnapshot): ChecklistRow[] {
  return snap.defense.map((d) => {
    const pos = position(d.pos)
    const depth = Number(d.auto.y.toFixed(1))
    const parts = [d.roleLabel, d.alignLabel, formatDepth(depth), d.hybrid && 'híbrido', d.help?.text, d.note]
    return {
      id: d.id,
      name: pos.name,
      short: pos.short,
      group: d.group,
      kind: d.kind,
      family: d.zone?.family,
      roleLabel: d.roleLabel,
      alignLabel: d.alignLabel,
      depth,
      hybrid: d.hybrid,
      note: d.note,
      snapshot: parts.filter(Boolean).join(' | '),
    }
  })
}

const formationById = (id: string) => FORMATIONS.find((f) => f.id === id)!

/** Las 48 combinaciones, calculadas contra Shotgun 2x2 con balón al centro. */
export function buildChecklist(): Combo[] {
  const formation = formationById(VERIFY_FORMATION_ID)
  return FRONTS.flatMap((front) =>
    COVERAGES.map((coverage) => {
      const base = { key: comboKey(front.id, coverage.id), title: `${front.name} + ${coverage.name}`, front, coverage }
      try {
        const snap = alignDefense(front, coverage.id, ASSIGNMENTS[front.id]?.[coverage.id], formation, 'M')
        return { ...base, rows: rowsOf(snap) }
      } catch (e) {
        return { ...base, rows: [], error: e instanceof Error ? e.message : String(e) }
      }
    }),
  )
}

/** El frente que Samuel revisa primero. */
export const BASE_FRONT = FRONTS.find((f) => f.id === INITIAL_SITUATION.frontId)!

export const adjustmentKey = (id: string) => `ajuste|${id}`

/** Los ajustes: uno por renglón de la tabla, con los defensores que mueve. Valen para los 6 frentes; se ven con el base. */
export function buildAdjustmentChecklist(): Combo[] {
  return ADJUSTMENTS.map((adjustment) => {
    const coverage = COVERAGES.find((c) => c.id === adjustment.coverages[0])!
    const snap = alignDefense(BASE_FRONT, coverage.id, ASSIGNMENTS[BASE_FRONT.id][coverage.id], formationById(adjustment.when), 'M', {}, () => adjustment)
    return {
      key: adjustmentKey(adjustment.id),
      title: adjustment.name,
      front: BASE_FRONT,
      coverage,
      adjustment,
      rows: rowsOf(snap).filter((r) => r.note),
    }
  })
}

/** Formaciones donde se puede ver un ajuste. */
export const formationsFor = (combo: Combo): Formation[] =>
  combo.adjustment
    ? FORMATIONS.filter((f) => adjustmentFor(combo.coverage.id, classifyShape(placeOffense(f, 'M'), ballX('M'))).adjustment === combo.adjustment)
    : FORMATIONS

/** Lo que queda a la vista. Las marcas de lo oculto no se tocan: el resumen se arma siempre con la lista completa. */
export function filterChecklist(combos: Combo[], filters: VerifyFilters): Combo[] {
  return combos
    .filter((c) => !filters.baseFront || c.front.id === BASE_FRONT.id)
    .map((c) => (filters.lbDb ? { ...c, rows: c.rows.filter((r) => r.group !== 'DL') } : c))
}

export function rowState(row: ChecklistRow, check: RowCheck | undefined): RowState {
  if (!check) return 'pending'
  if (check.snapshot !== row.snapshot) return 'changed'
  return check.status
}

export interface Progress {
  ok: number
  fix: number
  /** Sin marcar, o marcadas antes de que cambiara el contenido. */
  pending: number
  changed: number
  total: number
}

export function comboProgress(combo: Combo, checks: Record<string, RowCheck> | undefined): Progress {
  const p: Progress = { ok: 0, fix: 0, pending: 0, changed: 0, total: combo.rows.length }
  for (const row of combo.rows) {
    const st = rowState(row, checks?.[row.id])
    if (st === 'ok') p.ok++
    else if (st === 'fix') p.fix++
    else {
      p.pending++
      if (st === 'changed') p.changed++
    }
  }
  return p
}

const HASH_NAME = { L: 'hash izq.', M: 'balón al centro', R: 'hash der.' } as const

/** "(viendo Trips, hash izq.)" si la nota se escribió con otra formación u otro hash. */
export function viewSuffix(view: ViewRef): string {
  if (view.formationId === VERIFY_FORMATION_ID && view.hash === 'M') return ''
  const name = FORMATIONS.find((f) => f.id === view.formationId)?.name ?? view.formationId
  return ` (viendo ${name}, ${HASH_NAME[view.hash]})`
}

const summaryName = (c: Combo) => (c.adjustment ? `Ajuste: ${c.title}` : c.title)

/** Texto para pegar en el chat: qué hay que corregir, con las notas del coach. */
export function buildSummary(
  combos: Combo[],
  rows: Record<string, Record<string, RowCheck>>,
  notes: Record<string, ComboNote>,
  version: string,
): string {
  const progress = combos.map((c) => ({ c, p: comboProgress(c, rows[c.key]) }))
  const reviewed = (adjustments: boolean) => {
    const list = progress.filter(({ c }) => Boolean(c.adjustment) === adjustments)
    return `${list.filter(({ p }) => p.total > 0 && p.pending === 0).length}/${list.length}`
  }
  const withAdjustments = combos.some((c) => c.adjustment)
  const totalOk = progress.reduce((n, { p }) => n + p.ok, 0)
  const totalFix = progress.reduce((n, { p }) => n + p.fix, 0)

  const lines = [
    `DB Coach v${version} · Verificación (Shotgun 2x2, balón al centro)`,
    `Revisadas: ${reviewed(false)} combinaciones${withAdjustments ? ` y ${reviewed(true)} ajustes` : ''} · ${totalOk} OK · ${totalFix} por corregir`,
  ]

  for (const { c, p } of progress) {
    const note = notes[c.key]?.text.trim()
    if (p.fix === 0 && !note) continue
    lines.push('', summaryName(c))
    for (const row of c.rows) {
      const check = rows[c.key]?.[row.id]
      if (rowState(row, check) !== 'fix') continue
      lines.push(`  ✘ ${row.short} (${row.name}) · ${row.snapshot}`)
      if (check!.note.trim()) lines.push(`    Nota: ${check!.note.trim()}${viewSuffix(check!.view)}`)
    }
    if (note) lines.push(`  Nota general: ${note}${viewSuffix(notes[c.key].view)}`)
  }

  const pending = progress.filter(({ p }) => p.pending > 0).map(({ c }) => summaryName(c))
  if (pending.length) lines.push('', `Sin terminar (${pending.length}): ${pending.join(', ')}`)
  return lines.join('\n')
}
