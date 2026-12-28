import { FIELD_WIDTH, VIEW_TOP } from './geometry'
import type { DefenseSnapshot, Point, ResolvedZone } from './types'

// Dónde se escribe el nombre de cada zona en post-snap, sin tapar a un jugador ni a otro nombre.

export const LABEL_SIZE = 0.95
/** Ancho por letra de Barlow Condensed 700, un poco por arriba del real para dejar aire. */
const CHAR_WIDTH = 0.4 * LABEL_SIZE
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

const boxAt = (text: string, at: Point): Box => ({
  x: at.x,
  y: at.y,
  halfW: (text.length * CHAR_WIDTH) / 2 + PAD,
  halfH: LABEL_SIZE / 2 + PAD,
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

const inField = (b: Box) => b.x - b.halfW >= 0 && b.x + b.halfW <= FIELD_WIDTH && b.y + b.halfH <= VIEW_TOP

/** Lugares posibles dentro de la zona, del preferido (arriba al centro) al más lejano. */
function spots(zone: ResolvedZone): Point[] {
  const top = { x: zone.center.x, y: zone.center.y + zone.ry - 1.1 }
  const out: Point[] = []
  for (let y = top.y; y >= zone.center.y - zone.ry; y -= STEP) {
    for (let dx = 0; dx <= zone.rx; dx += STEP) {
      if ((dx / zone.rx) ** 2 + ((y - zone.center.y) / zone.ry) ** 2 > 1) break
      out.push({ x: top.x + dx, y })
      if (dx > 0) out.push({ x: top.x - dx, y })
    }
  }
  const far = (p: Point) => Math.hypot(p.x - top.x, p.y - top.y)
  return out.sort((a, b) => far(a) - far(b))
}

/** Un nombre por zona. Si no hay lugar libre, usa el que menos tape. */
export function placeZoneLabels(snap: DefenseSnapshot): PlacedLabel[] {
  const circles: Circle[] = [
    ...snap.defense.map((d) => ({ at: d.kind === 'zone' ? d.post : d.pre, r: DEFENDER_R })),
    ...snap.offense.map((o) => ({ at: o.pos, r: o.lineman ? LINEMAN_R : OFFENSE_R })),
  ]
  const placed: Box[] = []

  return snap.defense.flatMap((d) => {
    if (!d.zone) return []
    const text = d.zone.label
    let best = { box: boxAt(text, d.zone.center), cost: Infinity }
    for (const at of spots(d.zone)) {
      const box = boxAt(text, at)
      if (!inField(box)) continue
      const cost =
        circles.reduce((n, c) => n + circleOverlap(box, c), 0) + placed.reduce((n, other) => n + boxOverlap(box, other), 0)
      if (cost < best.cost) best = { box, cost }
      if (cost === 0) break
    }
    placed.push(best.box)
    return [{ id: d.id, text, at: { x: best.box.x, y: best.box.y } }]
  })
}
