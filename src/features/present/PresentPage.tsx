import { useEffect, useEffectEvent, useState } from 'react'
import { tvButton, tvPrimaryButton } from '../../components/ui/buttons'
import { useSketch } from '../../components/field/useSketch'
import { COVERAGES } from '../../data/coverages'
import { defenderShort } from '../../data/positions'
import { usePresentStore } from '../../store/fieldStore'
import { Diagram } from '../coverage-lab/Diagram'
import { FOCUS_OPTIONS, HASH_OPTIONS } from '../shared/options'
import { situationField } from '../shared/situationField'
import { DbCard } from '../shared/DbCard'
import { WakeLockNotice } from './WakeLockNotice'

const COVERS = COVERAGES.filter((c) => c.available).map((c) => c.id)

const exit = () => {
  window.location.hash = 'coberturas'
}

/** El campo a pantalla completa con una sola barra, para la TV. */
export function PresentPage() {
  const s = usePresentStore()
  const f = situationField(s)
  const { snap, concealed, moved, windows } = f
  const sketch = useSketch(f.key)
  const [choosing, setChoosing] = useState(false)
  /** Ficha cerrada a mano: el defensor sigue elegido, sin nada encima del campo. */
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const chosen = f.shown?.defense.find((d) => d.id === s.selectedId && d.id !== closedFor)

  const step = (by: 1 | -1) => {
    const i = COVERS.indexOf(s.coverageId)
    s.setSituation({ coverageId: COVERS[(i + by + COVERS.length) % COVERS.length] })
  }
  const random = () => {
    const others = COVERS.filter((id) => id !== s.coverageId)
    s.setSituation({ coverageId: others[Math.floor(Math.random() * others.length)] })
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'ArrowLeft') step(-1)
    else if (e.key === 'Escape') {
      if (choosing) setChoosing(false)
      else if (chosen) setClosedFor(chosen.id)
      else exit()
    } else if (e.code === 'Space' && e.target === document.body) s.togglePhase()
    else return
    e.preventDefault()
  })
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  const hash = HASH_OPTIONS.find((h) => h.value === s.hash)!.label
  const windowText = windows.map((d) => `${d.zone!.label} (${defenderShort(d.id, d.pos)})`).join(', ')

  return (
    <main className="flex h-dvh flex-col bg-ink">
      <div className="flex h-10 shrink-0 items-center justify-between gap-4 px-3 font-display text-tv-control font-bold sm:text-2xl">
        <h1 className="truncate">
          {f.title}
          <span className="text-muted">, {hash.toLowerCase()}</span>
        </h1>
        <p role="status" className="truncate text-accent">
          {windowText ? `Ventana: ${windowText}` : moved.length > 0 && `Movido: ${moved.join(', ')}`}
        </p>
      </div>

      <div className="relative grid min-h-0 flex-1 place-items-center">
        <div className="field-fit">
          {snap ? (
            <Diagram
              snap={snap}
              phase={s.phase}
              selectedId={s.selectedId}
              onSelect={(id) => {
                setClosedFor(null)
                s.select(id === s.selectedId ? null : id)
              }}
              onMove={s.move}
              view={f.view}
              dimmed={f.dimmed}
              sketch={sketch.layer()}
              arrowKeys={false}
              tv
              label={f.fieldLabel}
            />
          ) : (
            <p role="alert" className="p-6 text-center text-tv-control">
              No se puede dibujar esta combinación. {!f.result.ok && f.result.message}
            </p>
          )}
        </div>
        {/* En la esquina del backfield, del lado contrario al defensor: no tapa su zona. */}
        {chosen && (
          <aside
            aria-label="Ficha del defensor"
            className={`absolute bottom-2 max-h-[calc(100%-1rem)] w-88 max-w-[calc(100%-1rem)] overflow-y-auto portrait:inset-x-2 portrait:w-auto rounded-lg border border-line-strong bg-panel p-4 ${chosen.spot.x > snap!.ball.x ? 'left-2' : 'right-2'}`}
          >
            <DbCard
              d={chosen}
              snap={f.shown!}
              tv
              action={
                <button type="button" onClick={() => setClosedFor(chosen.id)} className={tvButton}>
                  Cerrar
                </button>
              }
            />
          </aside>
        )}
        {/* Flota sobre el borde del campo: si lo empujara, el campo cambiaría de tamaño. */}
        {choosing && (
          <div role="group" aria-label="Enfocar" className="absolute bottom-2 flex gap-1.5 rounded-lg border border-line-strong bg-panel p-1.5">
            {FOCUS_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={s.focus === o.value}
                onClick={() => {
                  s.setFocus(o.value)
                  setChoosing(false)
                }}
                className={tvButton}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div role="group" aria-label="Controles" className="flex min-h-16 shrink-0 flex-wrap items-center justify-center gap-1.5 bg-panel px-2 py-2">
        <button type="button" onClick={exit} className={`${tvButton} mr-auto`}>
          Salir
        </button>
        <button type="button" onClick={() => step(-1)} className={tvButton}>
          Anterior
        </button>
        <button type="button" onClick={() => step(1)} className={tvButton}>
          Siguiente
        </button>
        <button type="button" onClick={random} className={tvButton} title="Un cover al azar, distinto del actual">
          Al azar
        </button>
        <button type="button" onClick={s.toggleAnswer} className={`${tvButton} w-44`}>
          {concealed ? 'Mostrar respuesta' : 'Ocultar respuesta'}
        </button>
        <button type="button" onClick={s.togglePhase} className={`${tvPrimaryButton} w-28`}>
          {s.phase === 'pre' ? 'Snap' : 'Pre-snap'}
        </button>
        <button
          type="button"
          aria-expanded={choosing}
          data-on={s.focus !== 'all' || undefined}
          onClick={() => setChoosing(!choosing)}
          className={tvButton}
        >
          Enfocar
        </button>
        <button type="button" aria-pressed={sketch.active} onClick={sketch.toggle} className={tvButton}>
          Lápiz
        </button>
        <button
          type="button"
          disabled={!f.hasMoves && sketch.empty}
          onClick={() => {
            s.resetMoves()
            sketch.clear()
          }}
          className={`${tvButton} ml-auto`}
          title="Regresa a los jugadores a su lugar y borra los trazos"
        >
          Reset
        </button>
      </div>
      <WakeLockNotice />
    </main>
  )
}
