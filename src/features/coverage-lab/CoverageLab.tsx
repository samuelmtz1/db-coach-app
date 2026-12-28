import { useMemo } from 'react'
import { FieldHeading } from '../../components/ui/FieldHeading'
import { OptionGroup } from '../../components/ui/OptionGroup'
import { SnapToggle } from '../../components/ui/SnapToggle'
import { useSnapShortcut } from '../../components/ui/useSnapShortcut'
import { Legend } from '../../components/field/Legend'
import type { Hash } from '../../engine/types'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { defenderShort, position } from '../../data/positions'
import { useLabStore } from '../../store/labStore'
import { solve } from '../shared/solve'
import { Diagram } from './Diagram'

export const HASH_OPTIONS: { value: Hash; label: string }[] = [
  { value: 'L', label: 'Hash izq.' },
  { value: 'M', label: 'Centro' },
  { value: 'R', label: 'Hash der.' },
]

export function CoverageLab() {
  const s = useLabStore()
  const front = FRONTS.find((f) => f.id === s.frontId)!
  const coverage = COVERAGES.find((c) => c.id === s.coverageId)!
  const formation = FORMATIONS.find((f) => f.id === s.formationId)!

  const result = useMemo(
    () => solve({ frontId: s.frontId, coverageId: s.coverageId, formationId: s.formationId, hash: s.hash }, s.overrides),
    [s.frontId, s.coverageId, s.formationId, s.hash, s.overrides],
  )

  useSnapShortcut(s.togglePhase)

  const selected = result.ok ? result.snap.defense.find((d) => d.id === s.selectedId) : undefined
  const moved = result.ok ? result.snap.defense.filter((d) => d.moved) : []
  const title = `${front.name} · ${coverage.name} vs ${formation.name}`

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-6">
      <aside className="grid content-start gap-5 rounded-lg border border-line bg-panel p-4 sm:grid-cols-2 lg:grid-cols-1">
        <OptionGroup
          label="Frente"
          value={s.frontId}
          onChange={s.setFront}
          options={FRONTS.map((f) => ({ value: f.id, label: f.name, disabled: !f.available, hint: f.personnel }))}
          note={front.personnel}
        />
        <OptionGroup
          label="Cover"
          value={s.coverageId}
          onChange={s.setCoverage}
          options={COVERAGES.map((c) => ({ value: c.id, label: c.name.replace('Cover ', 'C'), disabled: !c.available, hint: c.summary }))}
          note={coverage.summary}
          noteLines={2}
        />
        <OptionGroup
          label="Formación ofensiva"
          value={s.formationId}
          onChange={s.setFormation}
          columns={2}
          options={FORMATIONS.map((f) => ({ value: f.id, label: f.name, disabled: !f.available }))}
        />
        <OptionGroup<Hash> label="Balón en" value={s.hash} onChange={s.setHash} options={HASH_OPTIONS} />
      </aside>

      <section className="min-w-0" aria-label="Diagrama">
        {/* Alto fijo: el campo no se mueve al cambiar de situación ni al mover a un defensor. */}
        <FieldHeading
          title={title}
          detail={
            result.ok && (
              <>
                Strength: <span className="text-text">{result.snap.strength === 'R' ? 'derecha' : 'izquierda'}</span> ·{' '}
                {result.snap.strengthReason}
              </>
            )
          }
        />
        <div className="mb-3 flex items-center gap-2">
          <SnapToggle phase={s.phase} onChange={s.setPhase} shortcut />
          <button
            type="button"
            onClick={s.resetOverrides}
            disabled={moved.length === 0}
            title="Regresa a los defensores movidos a su alineación de regla"
            className="min-h-11 rounded-lg border border-line bg-panel px-4 font-display text-lg font-bold transition-colors hover:border-muted active:bg-line disabled:border-transparent disabled:bg-transparent disabled:text-muted/70"
          >
            Reset
          </button>
        </div>

        {result.ok ? (
          <div className="relative overflow-hidden rounded-lg border border-line">
            <Diagram
              snap={result.snap}
              phase={s.phase}
              selectedId={s.selectedId}
              onSelect={(id) => s.select(id === s.selectedId ? null : id)}
              onMove={s.moveDefender}
              label={`${title}, ${s.phase === 'pre' ? 'pre-snap' : 'post-snap'}`}
            />
            {/* Esquina del backfield: ahí no se para nadie. */}
            <p
              role="status"
              className={
                moved.length
                  ? 'pointer-events-none absolute bottom-2 left-2 max-w-[90%] rounded-md bg-ink/90 px-3 py-1 font-display text-base font-semibold text-accent'
                  : 'sr-only'
              }
            >
              {moved.length > 0 && `Movido a mano: ${moved.map((d) => defenderShort(d.id, d.pos)).join(', ')}`}
            </p>
          </div>
        ) : (
          <div role="alert" className="grid min-h-64 place-items-center rounded-lg border border-line bg-panel p-6 text-center">
            <p>
              <span className="block font-display text-xl font-bold">No se puede dibujar esta combinación</span>
              <span className="text-muted">{result.message}</span>
            </p>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <Legend />
          <p className="min-h-6 max-w-xl text-sm" aria-live="polite">
            {selected ? (
              <>
                <span className="font-display text-base font-bold">{position(selected.pos).name}</span>
                {selected.hybrid && <span className="text-muted"> (híbrido)</span>}
                <span className="text-muted"> · </span>
                {selected.roleLabel}
                <span className="text-muted">
                  {' '}
                  · {selected.moved ? `movido a mano, a ${selected.pre.y.toFixed(0)} yd` : `${selected.alignLabel}, ${selected.pre.y.toFixed(0)} yd`}
                </span>
              </>
            ) : (
              <span className="text-muted">
                Toca un defensor para ver su responsabilidad. En pre-snap también puedes arrastrarlo: su responsabilidad no cambia.
              </span>
            )}
          </p>
        </div>
      </section>
    </div>
  )
}
