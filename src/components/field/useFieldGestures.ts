import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import type { Point } from '../../engine/types'
import { PointerTurn, dragThreshold, toField } from './pointer'

/** Un jugador que se puede tocar, en el lugar donde se ve. */
export interface Body {
  id: string
  at: Point
}

interface Options {
  bodies: Body[]
  /** Toque sin arrastre. null = pasto. */
  onTap?: (id: string | null) => void
  /** Si existe, los jugadores se arrastran. `first` avisa el inicio, para guardar un solo paso de deshacer. */
  onDrag?: (id: string, to: Point, first: boolean) => void
  /** Si existe, el dedo dibuja en lugar de mover. `start` es el primer punto del trazo. */
  onDraw?: (at: Point, start: boolean) => void
  /** Las flechas mueven al jugador con foco. Presentar las usa para cambiar de situación. */
  arrowKeys?: boolean
}

/** Radio de toque en yardas. Las áreas se enciman, así que gana el jugador más cercano. */
const REACH = 2.1

/** Un solo dedo manda en toda la pantalla: con otro, o con la palma, no se mueve ni se dibuja nada. */
const turn = new PointerTurn()

export function nearestBody(bodies: Body[], p: Point): Body | null {
  let best: Body | null = null
  let reach = REACH
  for (const b of bodies) {
    const d = Math.hypot(b.at.x - p.x, b.at.y - p.y)
    if (d <= reach) {
      best = b
      reach = d
    }
  }
  return best
}

const STEPS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
}

const playerOf = (target: EventTarget) => (target as Element).closest<SVGElement>('[data-player]')?.dataset.player

/**
 * Tocar, arrastrar y dibujar sobre el campo, igual en todas las pantallas. Se escucha en el contenedor
 * y no en cada jugador: así el dedo sigue mandando aunque se salga del círculo.
 */
export function useFieldGestures({ bodies, onTap, onDrag, onDraw, arrowKeys = true }: Options) {
  const ref = useRef<HTMLDivElement>(null)
  const gesture = useRef<{ pointer: number; x: number; y: number; body: Body | null; off: Point; moved: boolean; draw: boolean } | null>(null)
  const lastPointerUp = useRef(-Infinity)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  const at = (x: number, y: number) => toField(ref.current?.querySelector('svg'), x, y)

  // iOS Safari ignora touch-action dentro de un SVG: sin esto, arrastrar también movería la página.
  // En pasto vacío no se detiene: ahí el dedo sí desplaza.
  const holdPage = useEffectEvent((e: TouchEvent) => {
    const p = at(e.touches[0].clientX, e.touches[0].clientY)
    if (onDraw || (onDrag && p && nearestBody(bodies, p))) e.preventDefault()
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const listener = (e: TouchEvent) => holdPage(e)
    el.addEventListener('touchstart', listener, { passive: false })
    return () => el.removeEventListener('touchstart', listener)
  }, [])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const p = at(e.clientX, e.clientY)
    if (!p || !turn.take(e)) return
    // Con captura, el fin del toque siempre llega aquí y libera el turno.
    e.currentTarget.setPointerCapture(e.pointerId)
    const body = onDraw ? null : nearestBody(bodies, p)
    const off = body ? { x: body.at.x - p.x, y: body.at.y - p.y } : { x: 0, y: 0 }
    gesture.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, body, off, moved: false, draw: Boolean(onDraw) }
    onDraw?.(p, true)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    const p = at(e.clientX, e.clientY)
    if (!p) return
    if (g.draw) {
      onDraw?.(p, false)
      return
    }
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < dragThreshold(e.pointerType)) return
    const first = !g.moved
    g.moved = true
    if (!g.body || !onDrag) return
    if (first) setDraggingId(g.body.id)
    onDrag(g.body.id, { x: p.x + g.off.x, y: p.y + g.off.y }, first)
  }

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    turn.release(e)
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    gesture.current = null
    setDraggingId(null)
    lastPointerUp.current = performance.now()
    if (!g.moved && !g.draw && e.type === 'pointerup') onTap?.(g.body?.id ?? null)
  }

  // El click que sigue a un toque ya se resolvió arriba. Uno sin toque viene de un lector de pantalla.
  const onClick = (e: MouseEvent) => {
    if (performance.now() - lastPointerUp.current < 600) return
    const id = playerOf(e.target)
    if (id && !onDraw) onTap?.(id)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const id = playerOf(e.target)
    if (!id) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onTap?.(id)
      return
    }
    const body = bodies.find((b) => b.id === id)
    const step = STEPS[e.key]
    if (!step || !body || !onDrag || !arrowKeys) return
    e.preventDefault()
    onDrag(id, { x: body.at.x + step.x, y: body.at.y + step.y }, true)
  }

  return {
    draggingId,
    stage: {
      ref,
      style: { touchAction: onDraw ? 'none' : undefined },
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onLostPointerCapture: onPointerEnd,
      onClick,
      onKeyDown,
    },
  }
}
