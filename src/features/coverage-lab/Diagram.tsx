import { DefenseLayer, defenderAt, type AnySnapshot } from '../../components/field/DefenseLayer'
import { Field, sy } from '../../components/field/Field'
import { Ball, DefenderGlyph, Ghost, OffenseGlyph, PlayerMark, offenseName } from '../../components/field/Players'
import { SketchLines } from '../../components/field/Strokes'
import { useFieldGestures } from '../../components/field/useFieldGestures'
import type { SketchLayer } from '../../components/field/useSketch'
import { isShown } from '../../engine/conceal'
import { FULL_VIEW, type FieldView } from '../../engine/focus'
import { clampPlayer } from '../../engine/moves'
import type { Phase, Point } from '../../engine/types'
import { defenderSpoken, position } from '../../data/positions'
import { FIELD_COLORS } from '../../data/theme'

interface Props {
  snap: AnySnapshot
  phase: Phase
  selectedId: string | null
  onSelect: (id: string) => void
  label: string
  /** Si existe, los jugadores de los dos equipos se pueden arrastrar. */
  onMove?: (id: string, to: Point) => void
  dimmed?: Set<string>
  /** Defensores con halo blanco: cambian respecto al otro campo (Comparar). */
  marked?: Set<string>
  view?: FieldView
  /** Letras más grandes, para leer desde el fondo del salón. */
  tv?: boolean
  sketch?: SketchLayer
  arrowKeys?: boolean
}

/** El campo con los dos equipos: Coberturas, Comparar, Presentar, Quiz y Verificar. */
export function Diagram({ snap, phase, selectedId, onSelect, label, onMove, dimmed, marked, view = FULL_VIEW, tv, sketch, arrowKeys }: Props) {
  const offense = snap.offense.map((p) => ({ ...p, at: phase === 'post' ? (p.post ?? p.pos) : p.pos }))
  const offenseIds = new Set(offense.map((p) => p.id))
  const defenders = snap.defense.map((d) => ({ d, at: defenderAt(d, phase) }))

  const { draggingId, stage } = useFieldGestures({
    bodies: [...defenders.map(({ d, at }) => ({ id: d.id, at })), ...(onMove ? offense : [])],
    onTap: (id) => id && onSelect(id),
    onDrag: onMove && ((id, to) => onMove(id, clampPlayer(offenseIds.has(id) ? 'offense' : 'defense', phase, to))),
    onDraw: sketch?.onDraw,
    arrowKeys,
  })
  const draggable = Boolean(onMove) && !sketch?.onDraw
  const above = defenders.filter(({ at }) => at.y > view.top && at.x > view.x && at.x < view.x + view.w)

  return (
    <div {...stage} className={sketch?.onDraw && 'cursor-crosshair'}>
      <Field label={label} view={view}>
        <DefenseLayer
          snap={snap}
          phase={phase}
          selectedId={selectedId}
          dimmed={dimmed}
          view={view}
          tv={tv}
          under={
            <>
              {offense.map((p) => p.at !== p.pos && (p.at.x !== p.pos.x || p.at.y !== p.pos.y) && <Ghost key={`de-${p.id}`} at={p.pos} />)}
              {offense.map((p) => (
                <PlayerMark
                  key={p.id}
                  id={p.id}
                  at={p.at}
                  label={onMove && offenseName(p)}
                  selected={p.id === selectedId}
                  draggable={draggable}
                  dragging={p.id === draggingId}
                >
                  <OffenseGlyph label={p.label} lineman={p.lineman} />
                </PlayerMark>
              ))}
              <Ball at={snap.ball} />
            </>
          }
          renderDefender={(d, at) => (
            <PlayerMark
              key={d.id}
              id={d.id}
              at={at}
              label={isShown(d) ? `${defenderSpoken(d.id, d.pos)}${d.hybrid ? ' (híbrido)' : ''}: ${d.roleLabel}` : defenderSpoken(d.id, d.pos)}
              selected={d.id === selectedId}
              dimmed={dimmed?.has(d.id)}
              marked={marked?.has(d.id)}
              draggable={draggable}
              dragging={d.id === draggingId}
            >
              <DefenderGlyph d={d} tv={tv} />
            </PlayerMark>
          )}
        />
        {/* Enfocar recorta lo hondo: quien quedó arriba de la vista deja su nombre en el borde. */}
        {above.map(({ d, at }) => (
          <text
            key={d.id}
            x={at.x}
            y={sy(view.top) + 1.1}
            fontSize={1.2}
            fontWeight={700}
            fill={FIELD_COLORS.selected}
            stroke={FIELD_COLORS.casing}
            strokeWidth={0.3}
            paintOrder="stroke"
            textAnchor="middle"
            dominantBaseline="central"
            pointerEvents="none"
          >
            {position(d.pos).short} ↑
          </text>
        ))}
        {sketch && <SketchLines strokes={sketch.strokes} />}
      </Field>
    </div>
  )
}
