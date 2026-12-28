import { FIELD_MARGIN, FIELD_WIDTH, VIEW_BOTTOM, VIEW_TOP, resolveSide, sign } from './geometry'
import { isShown } from './conceal'
import type { DefenseSnapshot, HiddenSnapshot, RelSide } from './types'

/** Ver todo, un lado de la strength más grande, o solo a los DBs. */
export type Focus = 'all' | RelSide | 'DB'

/** Ventana del campo, en yardas. `top` es la yarda de arriba. */
export interface FieldView {
  x: number
  top: number
  w: number
  h: number
}

export const FULL_VIEW: FieldView = { x: -FIELD_MARGIN, top: VIEW_TOP, w: FIELD_WIDTH + FIELD_MARGIN * 2, h: VIEW_TOP - VIEW_BOTTOM }

const FOCUS_TOP = 20
/** Aire debajo del jugador más profundo de la ofensiva. */
const FOCUS_PAD = 1.4
/** Un defensor a menos de esto del balón cuenta para los dos lados. */
const OVER_BALL = 1.2

/** Recorta lo hondo y lo ancho en la misma proporción: el campo crece sin cambiar de tamaño en la pantalla. */
export function focusView(snap: DefenseSnapshot | HiddenSnapshot, side: RelSide): FieldView {
  const deepest = Math.min(...snap.offense.map((p) => p.pos.y))
  const h = FOCUS_TOP - Math.max(VIEW_BOTTOM, deepest - FOCUS_PAD)
  const w = (h * FULL_VIEW.w) / FULL_VIEW.h
  const right = resolveSide(side, snap.strength) === 'R'
  return { x: right ? FULL_VIEW.x + FULL_VIEW.w - w : FULL_VIEW.x, top: FOCUS_TOP, w, h }
}

/** ids de los defensores que se atenúan, o nada si se ven todos igual. */
export function dimmedBy(snap: DefenseSnapshot | HiddenSnapshot, focus: Focus): Set<string> | undefined {
  if (focus === 'all') return undefined
  const lit = (d: (typeof snap.defense)[number]) => {
    if (focus === 'DB') return d.group === 'DB' || (isShown(d) && d.hybrid)
    return (d.pre.x - snap.ball.x) * sign(resolveSide(focus, snap.strength)) >= -OVER_BALL
  }
  return new Set(snap.defense.filter((d) => !lit(d)).map((d) => d.id))
}
