import { useState } from 'react'
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch'
import { SnapToggle } from '../../components/ui/SnapToggle'
import { alignDefense } from '../../engine/align'
import type { Formation, Hash, Phase } from '../../engine/types'
import { ASSIGNMENTS } from '../../data/assignments'
import { COVERAGES } from '../../data/coverages'
import { VERIFY_FORMATION_ID } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { FIELD_COLORS, colorFor } from '../../data/theme'
import { useLabStore } from '../../store/fieldStore'
import { comboKey, useVerifyStore } from '../../store/verifyStore'
import { Diagram } from '../coverage-lab/Diagram'
import { HASH_OPTIONS } from '../shared/options'
import { BASE_FRONT, buildAdjustmentChecklist, buildChecklist, buildSummary, comboProgress, filterChecklist, formationsFor, rowState, type ChecklistRow, type Combo, type Progress } from './checklist'

type CopyStatus = 'idle' | 'copied' | 'failed'

/** El contenido no cambia mientras corre la app: las tablas se calculan una vez. */
const COMBOS = buildChecklist()
const ADJUSTMENT_LIST = buildAdjustmentChecklist()
const EVERYTHING = [...COMBOS, ...ADJUSTMENT_LIST]

export function VerifyMode() {
  const v = useVerifyStore()
  const combos = filterChecklist(COMBOS, v.filters)
  const reviewing = ADJUSTMENT_LIST.find((c) => c.key === v.adjustmentKey)
  const combo =
    reviewing ??
    combos.find((c) => c.key === comboKey(v.filters.baseFront ? BASE_FRONT.id : v.frontId, v.coverageId)) ?? combos[0]
  const checks = v.rows[combo.key]
  const progress = comboProgress(combo, checks)

  const [phase, setPhase] = useState<Phase>('post')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copy, setCopy] = useState<CopyStatus>('idle')

  // Un ajuste solo se ve contra las formaciones que lo piden.
  const formations = formationsFor(combo)
  const formation = formations.find((f) => f.id === v.view.formationId) ?? formations.find((f) => f.id === combo.adjustment?.when) ?? formations[0]
  const snap = diagramFor(combo, formation, v.view.hash)

  // El resumen incluye todas las marcas, también las que el filtro oculta.
  const summary = buildSummary(EVERYTHING, v.rows, v.notes, __APP_VERSION__)
  const list = reviewing ? ADJUSTMENT_LIST : combos
  const reviewed = list.filter((c) => {
    const p = comboProgress(c, v.rows[c.key])
    return p.total > 0 && p.pending === 0
  }).length

  const rowCount = (list: Combo[]) => list.reduce((n, c) => n + c.rows.length, 0)
  const filtered = v.filters.lbDb || v.filters.baseFront

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  const clearAll = () => {
    if (window.confirm('¿Borrar todas las marcas y notas guardadas en este dispositivo?')) {
      v.clearAll()
      setCopy('idle')
    }
  }

  // El link navega a #coberturas; antes deja lista la misma situación en ese tab.
  const openInLab = () => {
    const lab = useLabStore.getState()
    lab.setSituation({
      frontId: combo.front.id,
      coverageId: combo.coverage.id,
      formationId: formation.id,
      hash: v.view.hash,
      flipped: undefined,
      adjusted: combo.adjustment ? true : undefined,
    })
  }

  const pendingRows = combo.rows.filter((r) => {
    const st = rowState(r, checks?.[r.id])
    return st === 'pending' || st === 'changed'
  })
  const valuesWith = combo.adjustment ? (combo.adjustment.when === 'trips' ? 'Trips' : 'Bunch') : 'Shotgun 2x2'
  const isDefaultView = formation.id === (combo.adjustment?.when ?? VERIFY_FORMATION_ID) && v.view.hash === 'M'

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:gap-6">
      <aside className="flex flex-col gap-4">
        <section aria-labelledby="matrix-title" className="rounded-lg border border-line bg-panel p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="matrix-title" className="font-display text-xl font-bold">
              {reviewing ? 'Ajustes' : 'Combinaciones'}
            </h2>
            <p className="text-sm text-muted">
              <span className="font-semibold text-text">{reviewed}</span> de {list.length} {reviewing ? 'revisados' : 'revisadas'}
            </p>
          </div>
          <div className="mb-3">
            <SegmentedSwitch
              label="Qué se revisa"
              value={reviewing ? 'Ajustes' : 'Covers'}
              onChange={(part) => v.selectAdjustment(part === 'Ajustes' ? ADJUSTMENT_LIST[0].key : null)}
              options={['Covers', 'Ajustes']}
            />
          </div>
          {!reviewing && (
            <>
              <div role="group" aria-label="Filtros" className="mb-2 grid grid-cols-2 gap-1.5">
                <FilterButton active={v.filters.lbDb} onClick={() => v.setFilters({ lbDb: !v.filters.lbDb })}>
                  Solo LB y DB
                </FilterButton>
                <FilterButton active={v.filters.baseFront} onClick={() => v.setFilters({ baseFront: !v.filters.baseFront })}>
                  {`Solo ${BASE_FRONT.name}`}
                </FilterButton>
              </div>
              <p className="mb-3 text-sm text-muted" aria-live="polite">
                {filtered
                  ? `Con filtro: ves ${rowCount(combos)} de ${rowCount(COMBOS)} renglones. El resumen incluye todas tus marcas.`
                  : `Sin filtro: ves los ${rowCount(COMBOS)} renglones.`}
              </p>
            </>
          )}
          {reviewing ? (
            <StatusGrid
              columns="grid-cols-2"
              items={ADJUSTMENT_LIST}
              current={combo.key}
              nameOf={(c) => c.title.replaceAll('Cover ', 'C').replace('contra', 'vs')}
              onPick={(c) => v.selectAdjustment(c.key)}
            />
          ) : v.filters.baseFront ? (
            <StatusGrid
              columns="grid-cols-4"
              items={combos}
              current={combo.key}
              nameOf={(c) => c.coverage.name.replace('Cover ', 'C')}
              onPick={(c) => v.selectCombo(c.front.id, c.coverage.id)}
            />
          ) : (
            <Matrix combos={combos} current={combo.key} />
          )}
          <p className="mt-2 text-xs text-muted">✔ todo OK · ✘ con correcciones · 2/{combo.rows.length} en progreso</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copySummary}
              className="min-h-11 rounded-md border border-accent bg-accent px-4 font-display text-base font-bold text-ink transition-opacity hover:opacity-90 active:opacity-80"
            >
              Copiar resumen
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="min-h-11 rounded-md border border-line bg-panel-2 px-4 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line"
            >
              Borrar marcas
            </button>
          </div>
          <p className="mt-2 min-h-5 text-sm" aria-live="polite">
            {copy === 'copied' && 'Resumen copiado. Pégalo en el chat con Claude.'}
            {copy === 'failed' && (
              <span className="text-[#ff8f8f]">No se pudo copiar. Ábrelo abajo y cópialo a mano.</span>
            )}
          </p>
          <details className="mt-1" open={copy === 'failed' || undefined}>
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-muted hover:text-text">
              Ver resumen
            </summary>
            <textarea
              readOnly
              value={summary}
              aria-label="Resumen de la verificación"
              rows={8}
              className="mt-1 w-full resize-y rounded-md border border-line bg-ink p-2 font-mono text-xs text-text"
              onFocus={(e) => e.currentTarget.select()}
            />
          </details>
        </section>

        {/* En pantallas anchas el diagrama se queda a la vista mientras se recorre la lista. */}
        <section aria-label="Diagrama de la combinación" className="grid gap-2 lg:sticky lg:top-4">
          {snap ? (
            <div className="overflow-hidden rounded-lg border border-line">
              <Diagram
                snap={snap}
                phase={phase}
                selectedId={selectedId}
                onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                label={`${combo.front.name} · ${combo.coverage.name} vs ${formation.name}${combo.adjustment ? ', con ajuste' : ''}, ${phase === 'pre' ? 'pre-snap' : 'post-snap'}`}
              />
            </div>
          ) : (
            <p role="alert" className="rounded-lg border border-line bg-panel p-4 text-sm text-muted">
              No se puede dibujar esta combinación.
            </p>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid flex-1 gap-1 text-xs font-semibold text-muted">
              Formación
              <select
                value={formation.id}
                onChange={(e) => v.setView({ formationId: e.target.value })}
                className="min-h-11 rounded-md border border-line bg-panel-2 px-2 font-display text-base font-semibold text-text"
              >
                {formations.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid flex-1 gap-1 text-xs font-semibold text-muted">
              Balón en
              <select
                value={v.view.hash}
                onChange={(e) => v.setView({ hash: e.target.value as Hash })}
                className="min-h-11 rounded-md border border-line bg-panel-2 px-2 font-display text-base font-semibold text-text"
              >
                {HASH_OPTIONS.map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                  </option>
                ))}
              </select>
            </label>
            <SnapToggle phase={phase} onChange={setPhase} />
          </div>
          {!isDefaultView && (
            <p className="text-xs text-muted">
              La lista sigue con {valuesWith} al centro. Tus notas guardan que estabas viendo {formation.name}.
            </p>
          )}
        </section>
      </aside>

      <section aria-labelledby="combo-title" className="min-w-0">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="combo-title" className="font-display text-2xl font-bold leading-tight sm:text-3xl">
              {combo.adjustment ? combo.title : `${combo.front.name} · ${combo.coverage.name}`}
            </h2>
            <p className="text-sm text-muted">
              Valores con {valuesWith}, balón al centro · <ProgressText p={progress} />
            </p>
            {combo.adjustment && (
              <p className="mt-2 max-w-2xl">
                {combo.adjustment.explain} <span className="text-muted">Vale para los 6 frentes; aquí se ve con {combo.front.name}.</span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => pendingRows.forEach((r) => v.mark(combo.key, r.id, 'ok', r.snapshot))}
              disabled={pendingRows.length === 0}
              className="min-h-11 rounded-md border border-line bg-panel px-4 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line disabled:border-transparent disabled:bg-transparent disabled:text-muted/70"
            >
              Marcar pendientes OK ({pendingRows.length})
            </button>
            <a
              href="#coberturas"
              onClick={openInLab}
              className="inline-flex min-h-11 items-center rounded-md border border-line bg-panel px-4 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line"
            >
              Abrir en Coberturas
            </a>
          </div>
        </div>

        {combo.error ? (
          <p role="alert" className="rounded-lg border border-line bg-panel p-4">
            <span className="block font-display text-lg font-bold">Esta combinación tiene un error de contenido</span>
            <span className="text-sm text-muted">{combo.error}</span>
          </p>
        ) : (
          <ol className="grid gap-2">
            {combo.rows.map((row) => (
              <Row
                key={row.id}
                row={row}
                comboKey={combo.key}
                selected={row.id === selectedId}
                onSelect={() => setSelectedId(row.id === selectedId ? null : row.id)}
              />
            ))}
          </ol>
        )}

        <label className="mt-4 grid gap-1 text-sm font-semibold text-muted">
          Nota general de {combo.title}
          <textarea
            value={v.notes[combo.key]?.text ?? ''}
            onChange={(e) => v.setComboNote(combo.key, e.target.value)}
            rows={3}
            placeholder="Algo que no cabe en un solo jugador: la rotación, el número de rushers…"
            className="w-full resize-y rounded-md border border-line bg-panel-2 p-2 text-base font-normal text-text placeholder:text-muted/80"
          />
          <NoNamesHint />
        </label>
      </section>
    </div>
  )
}

function diagramFor(combo: Combo, formation: Formation, hash: Hash) {
  try {
    return alignDefense(combo.front, combo.coverage.id, ASSIGNMENTS[combo.front.id]?.[combo.coverage.id], formation, hash, {}, () => combo.adjustment)
  } catch {
    return null
  }
}

function ProgressText({ p }: { p: Progress }) {
  const parts = [`${p.ok} OK`]
  if (p.fix) parts.push(`${p.fix} por corregir`)
  if (p.pending) parts.push(`${p.pending} sin marcar`)
  return <span className="text-text">{parts.join(' · ')}</span>
}

/** Estado de una lista, en palabras y en una marca corta. */
function statusOf(p: Progress): { mark: string; text: string; tone: string } {
  if (p.fix) return { mark: `✘ ${p.fix}`, text: `${p.fix} por corregir`, tone: 'bg-panel-2 text-[#ff8f8f]' }
  if (p.total > 0 && p.pending === 0) return { mark: '✔', text: 'todo OK', tone: 'bg-panel-2 text-text' }
  if (p.ok) return { mark: `${p.ok}/${p.total}`, text: `${p.ok} de ${p.total} OK`, tone: 'bg-ink text-muted' }
  return { mark: '·', text: 'sin revisar', tone: 'bg-ink text-muted' }
}

interface StatusButtonProps {
  combo: Combo
  active: boolean
  /** Nombre visible. En la matriz ya lo dicen el renglón y la columna. */
  name?: string
  onPick: () => void
}

function StatusButton({ combo, active, name, onPick }: StatusButtonProps) {
  const checks = useVerifyStore((v) => v.rows[combo.key])
  const { mark, text, tone } = statusOf(comboProgress(combo, checks))
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${name ?? combo.title}: ${text}`}
      onClick={onPick}
      className={[
        'min-h-11 w-full rounded-md border px-1 font-display text-base font-bold tabular-nums transition-colors',
        active ? 'border-accent ring-2 ring-accent' : 'border-line hover:border-muted active:bg-line',
        tone,
      ].join(' ')}
    >
      {name && <span className="block leading-tight text-text">{name}</span>}
      <span className={name && 'block leading-tight'}>{mark}</span>
    </button>
  )
}

interface StatusGridProps {
  /** Clase completa de la rejilla. */
  columns: string
  items: Combo[]
  current: string
  nameOf: (c: Combo) => string
  onPick: (c: Combo) => void
}

function StatusGrid({ columns, items, current, nameOf, onPick }: StatusGridProps) {
  return (
    <div className={`grid gap-1.5 ${columns}`}>
      {items.map((c) => (
        <StatusButton key={c.key} combo={c} name={nameOf(c)} active={c.key === current} onPick={() => onPick(c)} />
      ))}
    </div>
  )
}

/** Covers en renglones y frentes en columnas: así caben 8 covers sin achicar los botones. */
function Matrix({ combos, current }: { combos: Combo[]; current: string }) {
  const selectCombo = useVerifyStore((v) => v.selectCombo)
  return (
    <table className="w-full table-fixed border-separate border-spacing-1">
      <caption className="sr-only">Estado de revisión por cover y frente</caption>
      <thead>
        <tr>
          <th scope="col" className="w-14">
            <span className="sr-only">Cover</span>
          </th>
          {FRONTS.map((f) => (
            <th key={f.id} scope="col" className="font-display text-sm font-semibold text-muted">
              {f.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {COVERAGES.map((c) => (
          <tr key={c.id}>
            <th scope="row" className="pr-1 text-left font-display text-sm leading-tight font-bold">
              {c.name.replace('Cover ', 'C')}
            </th>
            {FRONTS.map((f) => {
              const cb = combos.find((x) => x.key === comboKey(f.id, c.id))!
              return (
                <td key={f.id}>
                  <StatusButton combo={cb} active={cb.key === current} onPick={() => selectCombo(f.id, c.id)} />
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface RowProps {
  row: ChecklistRow
  comboKey: string
  selected: boolean
  onSelect: () => void
}

function Row({ row, comboKey: key, selected, onSelect }: RowProps) {
  const v = useVerifyStore()
  const check = v.rows[key]?.[row.id]
  const st = rowState(row, check)
  const color = colorFor(row.kind, row.family)

  return (
    <li
      className={[
        'rounded-md border bg-panel p-3 transition-colors',
        selected ? 'border-accent' : st === 'fix' ? 'border-[#ff8f8f]/60' : 'border-line',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          title="Resaltar en el diagrama"
          className="flex min-h-11 min-w-0 flex-1 basis-60 items-center gap-3 rounded-md text-left"
        >
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-[3px] font-display text-sm font-bold ${row.hybrid ? 'border-dashed' : ''}`}
            style={{
              borderColor: color,
              background: FIELD_COLORS.defense,
              color: row.hybrid ? FIELD_COLORS.hybridText : '#ffffff',
            }}
            aria-hidden="true"
          >
            {row.short}
          </span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold leading-tight">
              {row.name}
              {row.hybrid && <span className="ml-1.5 text-sm font-semibold text-muted">híbrido</span>}
            </span>
            <span className="block leading-snug">{row.roleLabel}</span>
            <span className="block text-sm text-muted">
              {row.alignLabel} · {row.depth} yd
            </span>
            {row.note && <span className="mt-1 block leading-snug">{row.note}</span>}
          </span>
        </button>
        <div role="group" aria-label={`Revisión de ${row.name}`} className="flex gap-1.5">
          <MarkButton active={st === 'ok'} onClick={() => v.mark(key, row.id, 'ok', row.snapshot)}>
            ✔ OK
          </MarkButton>
          <MarkButton active={st === 'fix'} tone="fix" onClick={() => v.mark(key, row.id, 'fix', row.snapshot)}>
            ✘ Corregir
          </MarkButton>
        </div>
      </div>
      {st === 'changed' && (
        <p className="mt-2 text-sm text-accent">El contenido cambió desde tu revisión. Revísalo otra vez.</p>
      )}
      {st === 'fix' && (
        <label className="mt-2 grid gap-1 text-sm font-semibold text-muted">
          ¿Qué hay que corregir?
          <textarea
            value={check?.note ?? ''}
            onChange={(e) => v.setRowNote(key, row.id, e.target.value)}
            rows={2}
            placeholder="Ej.: a 8 yd, no a 7. Por fuera del #2."
            className="w-full resize-y rounded-md border border-line bg-panel-2 p-2 text-base font-normal text-text placeholder:text-muted/80"
          />
          <NoNamesHint />
        </label>
      )}
    </li>
  )
}

/** Las notas son de football. Los jugadores son menores: sus nombres no se guardan aquí. */
function NoNamesHint() {
  return <span className="text-xs font-normal">No escribas nombres de jugadores.</span>
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'min-h-11 rounded-md border px-3 font-display text-base font-semibold transition-colors',
        active ? 'border-accent bg-accent text-ink' : 'border-line bg-panel-2 text-text hover:border-muted active:bg-line',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

function MarkButton({
  active,
  tone = 'ok',
  onClick,
  children,
}: {
  active: boolean
  tone?: 'ok' | 'fix'
  onClick: () => void
  children: string
}) {
  const on = tone === 'ok' ? 'border-accent bg-accent text-ink' : 'border-[#ff4d4d] bg-[#ff4d4d] text-ink'
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={[
        'min-h-11 rounded-md border px-3 font-display text-base font-bold whitespace-nowrap transition-colors',
        active ? on : 'border-line bg-panel-2 text-text hover:border-muted active:bg-line',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

