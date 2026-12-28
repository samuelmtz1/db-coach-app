import { FULL_VIEW, type FieldView } from './focus'
import { FIELD_WIDTH } from './geometry'
import type { DefenseSnapshot, Point, ResolvedZone } from './types'

// Dónde se escribe el nombre de cada zona en post-snap, sin tapar a un jugador ni a otro nombre.

export const LABEL_SIZE = 0.95
/** Ancho por letra de Barlow Condensed 700, un poco por arriba del real para dejar aire. */
const CHAR_WIDTH = 0.4
/** Aire alrededor del texto: el borde oscuro de las letras. */
const PAD = 0.15
const STEP = 0.4

/** Radio que ocupa cada círculo, con su anillo. */
const DEFENDER_R = 1.3
const OFFENSE_R = 1.1
const LINEMAN_R = 0.95

export interface PlacedLabel {
  /** id del defensor que juega la zona. */
  id: string
  text: string
  at: Point
}

interface Box {
  x: number
  y: number
  halfW: number
  halfH: number
}

interface Circle {
  at: Point
  r: number
}

const boxAt = (text: string, at: Point, size: number): Box => ({
  x: at.x,
  y: at.y,
  halfW: (text.length * CHAR_WIDTH * size) / 2 + PAD,
  halfH: size / 2 + PAD,
})

/** Cuánto se mete un círculo en la caja (0 = no se tocan). */
function circleOverlap(b: Box, c: Circle): number {
  const dx = Math.max(0, Math.abs(c.at.x - b.x) - b.halfW)
  const dy = Math.max(0, Math.abs(c.at.y - b.y) - b.halfH)
  return Math.max(0, c.r - Math.hypot(dx, dy))
}

function boxOverlap(a: Box, b: Box): number {
  const x = a.halfW + b.halfW - Math.abs(a.x - b.x)
  const y = a.halfH + b.halfH - Math.abs(a.y - b.y)
  return x > 0 && y > 0 ? Math.min(x, y) : 0
}

const inside = (b: Box, v: FieldView) =>
  b.x - b.halfW >= Math.max(0, v.x) && b.x + b.halfW <= Math.min(FIELD_WIDTH, v.x + v.w) && b.y + b.halfH <= v.top

/** Las zonas del mismo tamaño comparten sus lugares: solo cambia el centro. */
const spotCache = new Map<string, Point[]>()

/** Lugares posibles dentro de la zona, medidos desde su centro: del preferido (arriba al centro) al más lejano. */
function spots({ center, rx, ry }: ResolvedZone, view: FieldView): Point[] {
  const top = Math.min(ry, view.top - center.y) - 1.1
  const key = `${rx.toFixed(2)}|${ry}|${top.toFixed(2)}`
  const cached = spotCache.get(key)
  if (cached) return cached
  const out: Point[] = []
  for (let y = top; y >= -ry; y -= STEP) {
    for (let x = 0; x <= rx; x += STEP) {
      if ((x / rx) ** 2 + (y / ry) ** 2 > 1) break
      out.push({ x, y })
      if (x > 0) out.push({ x: -x, y })
    }
  }
  const far = (p: Point) => p.x ** 2 + (p.y - top) ** 2
  out.sort((a, b) => far(a) - far(b))
  spotCache.set(key, out)
  return out
}

/** Un nombre por zona. Si no hay lugar libre, usa el que menos tape. */
export function placeZoneLabels(snap: DefenseSnapshot, { view = FULL_VIEW, size = LABEL_SIZE } = {}): PlacedLabel[] {
  const circles: Circle[] = [
    ...snap.defense.map((d) => ({ at: d.spot, r: DEFENDER_R })),
    ...snap.offense.map((o) => ({ at: o.post ?? o.pos, r: o.lineman ? LINEMAN_R : OFFENSE_R })),
  ]
  const placed: Box[] = []

  return snap.defense.flatMap((d) => {
    if (!d.zone) return []
    const text = d.window ? `Ventana: ${d.zone.label}` : d.zone.label
    const zone = d.zone
    // Solo estorban los jugadores que tocan la zona o su nombre.
    const near = circles.filter(
      (c) => Math.abs(c.at.x - zone.center.x) < zone.rx + 8 && Math.abs(c.at.y - zone.center.y) < zone.ry + 3,
    )
    let best = { box: boxAt(text, zone.center, size), cost: Infinity }
    for (const p of spots(zone, view)) {
      const box = boxAt(text, { x: zone.center.x + p.x, y: zone.center.y + p.y }, size)
      if (!inside(box, view)) continue
      let cost = 0
      for (let i = 0; i < near.length && cost < best.cost; i++) cost += circleOverlap(box, near[i])
      for (let i = 0; i < placed.length && cost < best.cost; i++) cost += boxOverlap(box, placed[i])
      if (cost < best.cost) best = { box, cost }
      if (cost === 0) break
    }
    placed.push(best.box)
    return [{ id: d.id, text, at: { x: best.box.x, y: best.box.y } }]
  })
}
