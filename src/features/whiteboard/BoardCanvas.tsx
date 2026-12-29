import { useRef } from 'react'
import { DefenseLayer } from '../../components/field/DefenseLayer'
import { Field, sy } from '../../components/field/Field'
import { Ball, DefenderGlyph, Ghost, OffenseGlyph, PlayerMark, offenseName } from '../../components/field/Players'
import { StrokeLine } from '../../components/field/Strokes'
import { nearestBody, useFieldGestures } from '../../components/field/useFieldGestures'
import { extendStroke } from '../../components/field/useSketch'
import { clampBoardPoint, distToPolyline } from '../../engine/board'
import { ballX } from '../../engine/geometry'
import type { DefenseSnapshot, Phase, Point } from '../../engine/types'
import { defenderSpoken } from '../../data/positions'
import { FIELD_COLORS } from '../../data/theme'
import { moveOnBoard, newStrokeId, useBoardStore, type BoardDoc, type BoardPlayerState, type BoardRoute, type PenColor } from '../../store/boardStore'

export const PEN_COLORS: Record<PenColor, string> = { white: '#ffffff', yellow: '#ffd23f', red: '#ff4d4d' }

/** Radio del borrador, en yardas. */
const ERASE_RADIUS = 1.1

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y })

/** Puntos absolutos de la ruta de un jugador, empezando en el jugador. */
export function routeLine(player: BoardPlayerState, route: BoardRoute): Point[] {
  return [player.pos, ...route.points.map((o) => add(player.pos, o))]
}

/** Borra lo que esté bajo el borrador: trazos, rutas y círculos de pre-snap. */
function eraseAt(doc: BoardDoc, p: Point): BoardDoc | null {
  const strokes = doc.strokes.filter((s) => distToPolyline(p, s.points) > ERASE_RADIUS)
  const routes = { ...doc.routes }
  let changed = strokes.length !== doc.strokes.length
  for (const pl of doc.players) {
    const r = routes[pl.id]
    if (r && r.points.length > 0 && distToPolyline(p, routeLine(pl, r)) <= ERASE_RADIUS) {
      delete routes[pl.id]
      changed = true
    }
  }
  const players = doc.players.map((pl) => {
    if (pl.presnap && Math.hypot(pl.presnap.x - p.x, pl.presnap.y - p.y) <= ERASE_RADIUS) {
      changed = true
      return { ...pl, presnap: undefined }
    }
    return pl
  })
  return changed ? { ...doc, strokes, routes, players } : null
}

interface Props {
  defense: DefenseSnapshot | null
  phase: Phase
  label: string
}

/** El campo del Whiteboard. Con Mover se arrastra a cualquiera de los 22; las demás herramientas dibujan. */
export function BoardCanvas({ defense, phase, label }: Props) {
  const doc = useBoardStore((s) => s.doc)
  const ui = useBoardStore((s) => s.ui)
  const selectedId = useBoardStore((s) => s.selectedId)
  const { select, commit, beginGesture, live } = useBoardStore.getState()
  /** El borrado guarda su paso de deshacer solo cuando de verdad borró algo. */
  const erased = useRef(false)

  const offense = doc.players.map((p) => ({ ...p, at: (phase === 'post' && doc.offensePost?.[p.id]) || p.pos }))
  const skill = offense.filter((p) => !p.lineman)
  const defenders = (defense?.defense ?? []).map((d) => ({ id: d.id, at: phase === 'post' ? d.spot : d.pre }))

  const addRoutePoint = (p: Point) => {
    const hit = nearestBody(skill, p)
    if (hit) {
      select(hit.id)
      return
    }
    const pl = doc.players.find((x) => x.id === selectedId)
    if (!pl) return
    const at = clampBoardPoint(p)
    commit((d) => {
      const prev = d.routes[pl.id]
      const route: BoardRoute = {
        points: [...(prev?.points ?? []), { x: at.x - pl.pos.x, y: at.y - pl.pos.y }],
        dashed: prev && prev.points.length ? prev.dashed : ui.dashed,
        templateId: null,
      }
      return { ...d, routes: { ...d.routes, [pl.id]: route } }
    })
  }

  const draw = (p: Point, start: boolean) => {
    if (ui.tool === 'route') {
      if (start) addRoutePoint(p)
      return
    }
    if (ui.tool === 'pen') {
      if (start) {
        beginGesture()
        live((d) => ({ ...d, strokes: [...d.strokes, { id: newStrokeId(), points: [p, p], dashed: ui.dashed, color: ui.color }] }))
      } else {
        live((d) => ({
          ...d,
          strokes: d.strokes.map((s, i) => (i === d.strokes.length - 1 ? { ...s, points: extendStroke(s.points, p) } : s)),
        }))
      }
      return
    }
    if (start) erased.current = false
    const next = eraseAt(useBoardStore.getState().doc, p)
    if (!next) return
    if (!erased.current) beginGesture()
    erased.current = true
    live(() => next)
  }

  const moving = ui.tool === 'move'
  const { draggingId, stage } = useFieldGestures({
    bodies: [...defenders, ...offense],
    // Solo receptores, backs y el QB llevan ruta: tocar a otro, o al pasto, suelta al elegido.
    onTap: (id) => select(id !== selectedId && skill.some((p) => p.id === id) ? id : null),
    onDrag: (id, to, first) => {
      if (first) {
        beginGesture()
        if (skill.some((p) => p.id === id)) select(id)
      }
      live((d) => moveOnBoard(d, ui, id, to))
    },
    onDraw: moving ? undefined : draw,
  })

  const mark = (p: (typeof offense)[number]) => (
    <PlayerMark
      key={p.id}
      id={p.id}
      at={p.at}
      label={offenseName(p)}
      selected={p.id === selectedId}
      draggable={moving}
      dragging={p.id === draggingId}
    >
      <OffenseGlyph label={p.label} lineman={p.lineman} />
    </PlayerMark>
  )

  /** La línea va debajo de la defensa, para que se vea la flecha del rush. */
  const line = (
    <>
      {offense.map((p) => p.at !== p.pos && <Ghost key={`de-${p.id}`} at={p.pos} />)}
      {offense.filter((p) => p.lineman).map(mark)}
      <Ball at={{ x: ballX(doc.hash), y: 0 }} />
    </>
  )

  /** Lo que dibujó el coach, los receptores y los backs: va encima de la defensa. */
  const board = (
    <>
      <g pointerEvents="none" aria-hidden="true">
        {doc.strokes.map((s) => (
          <StrokeLine key={s.id} points={s.points} color={PEN_COLORS[s.color]} dashed={s.dashed} />
        ))}

        {doc.players.map((p) =>
          p.presnap ? (
            <g key={`mo-${p.id}`}>
              <MotionLine from={p.presnap} to={p.pos} />
              <circle
                cx={p.presnap.x}
                cy={sy(p.presnap.y)}
                r={1}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.9}
                strokeWidth={0.16}
                strokeDasharray="0.35 0.28"
              />
            </g>
          ) : null,
        )}

        {doc.players.map((p) => {
          const r = doc.routes[p.id]
          if (!r || r.points.length === 0) return null
          const line = routeLine(p, r)
          return (
            <polyline
              key={`r-${p.id}`}
              points={line.map((q) => `${q.x},${sy(q.y)}`).join(' ')}
              fill="none"
              stroke={p.id === selectedId ? FIELD_COLORS.selected : '#ffffff'}
              strokeWidth={0.3}
              strokeLinejoin="round"
              strokeDasharray={r.dashed ? '0.8 0.55' : undefined}
              markerEnd={p.id === selectedId ? 'url(#arrow-route-sel)' : 'url(#arrow-white)'}
            />
          )
        })}
      </g>

      <defs>
        <marker id="arrow-white" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#ffffff" />
        </marker>
        <marker id="arrow-route-sel" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={FIELD_COLORS.selected} />
        </marker>
      </defs>

      {skill.map(mark)}
    </>
  )

  return (
    <div {...stage} data-tool={ui.tool} className={moving ? undefined : 'cursor-crosshair'}>
      <Field label={label}>
        {defense ? (
          <DefenseLayer
            snap={defense}
            phase={phase}
            under={line}
            renderDefender={(d, at) => (
              <PlayerMark
                key={d.id}
                id={d.id}
                at={at}
                label={defenderSpoken(d.id, d.pos)}
                draggable={moving}
                dragging={d.id === draggingId}
              >
                <DefenderGlyph d={d} />
              </PlayerMark>
            )}
          >
            {board}
          </DefenseLayer>
        ) : (
          <>
            {line}
            {board}
          </>
        )}
      </Field>
    </div>
  )
}

function MotionLine({ from, to }: { from: Point; to: Point }) {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  if (len < 2.2) return null
  // Se recorta en los dos extremos para no pasar por encima de los círculos.
  const ux = (to.x - from.x) / len
  const uy = (to.y - from.y) / len
  return (
    <line
      x1={from.x + ux * 1.1}
      y1={sy(from.y + uy * 1.1)}
      x2={to.x - ux * 1.2}
      y2={sy(to.y - uy * 1.2)}
      stroke="#ffffff"
      strokeWidth={0.22}
      strokeDasharray="0.6 0.45"
    />
  )
}
