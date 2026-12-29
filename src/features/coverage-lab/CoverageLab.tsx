import { useRef, useState } from 'react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FieldHeading } from '../../components/ui/FieldHeading'
import { OptionGroup } from '../../components/ui/OptionGroup'
import { SnapToggle } from '../../components/ui/SnapToggle'
import { barButton, panelButton, primaryButton, toggleButton } from '../../components/ui/buttons'
import { SegmentedSwitch } from '../../components/ui/SegmentedSwitch'
import { useMediaQuery } from '../../components/ui/useMediaQuery'
import { useSnapShortcut } from '../../components/ui/useSnapShortcut'
import { Legend } from '../../components/field/Legend'
import { useSketch } from '../../components/field/useSketch'
import type { Focus } from '../../engine/focus'
import type { DefenseSnapshot, Hash } from '../../engine/types'
import { FRONTS } from '../../data/fronts'
import { defenderShort, position } from '../../data/positions'
import { useBoardStore } from '../../store/boardStore'
import { useLabStore, usePresentStore } from '../../store/fieldStore'
import { AdjustOption } from '../shared/AdjustOption'
import { CoverOptions } from '../shared/CoverOptions'
import { DbCard } from '../shared/DbCard'
import { FOCUS_OPTIONS, FORMATION_OPTIONS, HASH_OPTIONS } from '../shared/options'
import { SideOption } from '../shared/SideOption'
import { pickSituation } from '../shared/situation'
import { situationField } from '../shared/situationField'
import { Diagram } from './Diagram'
import { boardHasWork, openInWhiteboard } from './openInWhiteboard'

export function CoverageLab() {
  const s = useLabStore()
  const f = situationField(s)
  const { snap, shown, concealed, moved, windows } = f
  const sketch = useSketch(f.key)
  const [confirming, setConfirming] = useState(false)
  const [panel, setPanel] = useState<'Defensa' | 'Ofensiva'>('Defensa')
  const wide = useMediaQuery('(min-width: 1024px)')
  const panelRef = useRef<HTMLElement>(null)

  /** Suelta al defensor y deja el foco en el panel, que vuelve a mostrar la situación. */
  const done = () => {
    s.select(null)
    panelRef.current?.focus({ preventScroll: true })
  }
  const chosen = shown?.defense.find((d) => d.id === s.selectedId)
  const card = chosen && (
    <DbCard
      d={chosen}
      snap={shown!}
      action={
        <button type="button" onClick={done} className={`${panelButton} px-5`}>
          Listo
        </button>
      }
    />
  )
  // A lo ancho, la ficha toma el lugar del panel. En una columna va bajo el campo, para no moverlo.
  const beside = wide && card
  // Las dos partes comparten lugar: el panel mide siempre lo mismo y el campo no brinca.
  const section = (side: 'Defensa' | 'Ofensiva') =>
    `[grid-area:1/1] grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1 ${side === panel ? '' : 'invisible'}`

  useSnapShortcut(s.togglePhase)

  const scene = { ...pickSituation(s), moves: s.moves, phase: s.phase, concealed }
  const toWhiteboard = () => {
    if (boardHasWork(useBoardStore.getState().doc)) setConfirming(true)
    else openInWhiteboard(scene)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-6">
      <aside
        ref={panelRef}
        tabIndex={-1}
        aria-label={beside ? 'Ficha del defensor' : 'Situación'}
        className="grid content-start gap-4 rounded-lg border border-line bg-panel p-4"
      >
        {beside ? (
          card
        ) : (
          <>
            <SegmentedSwitch label="Qué se elige" value={panel} onChange={setPanel} options={['Defensa', 'Ofensiva']} />
            <div className="grid">
              <div className={section('Defensa')}>
                <OptionGroup
                  label="Frente"
                  value={s.frontId}
                  onChange={(frontId) => s.setSituation({ frontId })}
                  options={FRONTS.map((x) => ({ value: x.id, label: x.name, disabled: !x.available, hint: x.personnel }))}
                  note={f.front.personnel}
                />
                <CoverOptions
                  frontId={s.frontId}
                  coverageId={s.coverageId}
                  onChange={(coverageId) => s.setSituation({ coverageId })}
                  concealed={concealed}
                />
                <AdjustOption
                  found={f.adjustment}
                  adjusted={s.adjusted}
                  onChange={(adjusted) => s.setSituation({ adjusted: adjusted || undefined })}
                  concealed={concealed}
                />
              </div>
              <div className={section('Ofensiva')}>
                <OptionGroup
                  label="Formación ofensiva"
                  value={s.formationId}
                  onChange={(formationId) => s.setSituation({ formationId })}
                  options={FORMATION_OPTIONS}
                />
                <SideOption
                  formationId={s.formationId}
                  flipped={s.flipped}
                  onChange={(flipped) => s.setSituation({ flipped: flipped || undefined })}
                />
                <OptionGroup<Hash> label="Balón en" value={s.hash} onChange={(hash) => s.setSituation({ hash })} options={HASH_OPTIONS} />
              </div>
            </div>
          </>
        )}
      </aside>

      <section className="min-w-0" aria-label="Diagrama">
        {/* Nada de lo que está arriba del campo cambia de alto: el campo no se mueve a media explicación. */}
        <FieldHeading
          title={f.title}
          detail={
            snap && (
              <>
                Strength: <span className="text-text">{snap.strength === 'R' ? 'derecha' : 'izquierda'}</span> · {snap.strengthReason}
              </>
            )
          }
        />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={s.toggleAnswer} className={`${barButton} w-44`} title="Oculta o muestra lo que delata el cover en pre-snap">
            {concealed ? 'Mostrar respuesta' : 'Ocultar respuesta'}
          </button>
          <SnapToggle phase={s.phase} onChange={s.setPhase} shortcut />
          <button type="button" onClick={s.resetMoves} disabled={!f.hasMoves} title="Regresa a todos a su lugar" className={barButton}>
            Reset
          </button>
          <a
            href="#presentar"
            onClick={() => usePresentStore.getState().setSituation(pickSituation(s))}
            className={`${primaryButton} sm:ml-auto`}
            title="El campo a pantalla completa, con la respuesta oculta"
          >
            Presentar
          </a>
        </div>

        {snap ? (
          <div className="relative overflow-hidden rounded-lg border border-line">
            <Diagram
              snap={snap}
              phase={s.phase}
              selectedId={s.selectedId}
              onSelect={(id) => s.select(id === s.selectedId ? null : id)}
              onMove={s.move}
              view={f.view}
              dimmed={f.dimmed}
              sketch={sketch.layer()}
              label={f.fieldLabel}
            />
            {/* Esquina del backfield: ahí casi nunca se para nadie. */}
            <p
              role="status"
              className={
                moved.length + windows.length
                  ? 'pointer-events-none absolute bottom-2 left-2 max-w-[90%] rounded-md bg-ink/90 px-3 py-1 font-display text-base font-semibold text-accent'
                  : 'sr-only'
              }
            >
              {moved.length > 0 && <span className="block">Movido a mano: {moved.join(', ')}</span>}
              {windows.length > 0 && (
                <span className="block text-text">
                  Ventana abierta: {windows.map((d) => `${d.zone!.label} (${defenderShort(d.id, d.pos)})`).join(', ')}
                </span>
              )}
            </p>
          </div>
        ) : (
          <div role="alert" className="grid min-h-64 place-items-center rounded-lg border border-line bg-panel p-6 text-center">
            <p>
              <span className="block font-display text-xl font-bold">No se puede dibujar esta combinación</span>
              <span className="text-muted">{!f.result.ok && f.result.message}</span>
            </p>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="w-full max-w-96">
            <OptionGroup<Focus> label="Enfocar" value={s.focus} onChange={s.setFocus} columns={4} options={FOCUS_OPTIONS} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={sketch.active}
              onClick={sketch.toggle}
              className={toggleButton}
              title="Raya sobre el campo. Se borra al cambiar de situación"
            >
              Lápiz
            </button>
            <button type="button" onClick={sketch.clear} disabled={sketch.empty} className={barButton}>
              Borrar trazos
            </button>
            <button type="button" onClick={toWhiteboard} className={barButton} title="Lleva esta situación a tu Pizarra">
              Abrir en Whiteboard
            </button>
          </div>
        </div>

        {!wide && card && <div className="mt-3 rounded-lg border border-line bg-panel p-4">{card}</div>}

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          {concealed ? <p className="text-sm text-muted">Respuesta oculta: los colores aparecen con el snap.</p> : <Legend />}
          <p className="min-h-6 max-w-xl text-sm" aria-live="polite">
            <SelectedText id={s.selectedId} snap={shown} phase={s.phase} concealed={concealed} />
          </p>
        </div>
      </section>

      {confirming && (
        <ConfirmDialog
          title="¿Reemplazar tu Pizarra?"
          confirmLabel="Reemplazar"
          onClose={() => setConfirming(false)}
          onConfirm={() => openInWhiteboard(scene)}
        >
          Tiene dibujos o jugadores movidos. Si la reemplazas, puedes recuperarla en Whiteboard con Deshacer mientras no recargues la app.
        </ConfirmDialog>
      )}
    </div>
  )
}

interface SelectedProps {
  id: string | null
  snap: DefenseSnapshot | null
  phase: 'pre' | 'post'
  concealed: boolean
}

/** Lo que se sabe del jugador elegido. Con la respuesta oculta, nada. */
function SelectedText({ id, snap, phase, concealed }: SelectedProps) {
  const d = snap?.defense.find((x) => x.id === id)
  if (d) {
    const here = phase === 'pre' ? d.pre : d.spot
    const byHand = phase === 'pre' ? d.moved : d.movedPost
    return (
      <>
        <span className="font-display text-base font-bold">{position(d.pos).name}</span>
        {d.hybrid && <span className="text-muted"> (híbrido)</span>}
        <span className="text-muted"> · </span>
        {d.roleLabel}
        <span className="text-muted">
          {' '}
          · {byHand ? `movido a mano, a ${here.y.toFixed(0)} yd` : `${d.alignLabel}, ${d.pre.y.toFixed(0)} yd`}
        </span>
        {d.window && phase === 'post' && <span className="text-accent"> · dejó su zona sola</span>}
      </>
    )
  }
  const p = snap?.offense.find((x) => x.id === id)
  if (p) {
    const by = snap!.defense.filter((x) => x.manTargetId === p.id).map((x) => defenderShort(x.id, x.pos))
    return (
      <>
        <span className="font-display text-base font-bold">{p.label || p.id}</span>
        {by.length > 0 && <span className="text-muted"> · en man con {by.join(' y ')}</span>}
      </>
    )
  }
  return (
    <span className="text-muted">
      {concealed
        ? 'Pregunta qué cover es y haz el snap para mostrarlo.'
        : 'Toca un defensor para ver su ficha. Arrastra a cualquier jugador, antes o después del snap.'}
    </span>
  )
}
