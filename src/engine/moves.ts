import { FIELD_WIDTH, VIEW_BOTTOM, VIEW_TOP } from './geometry'
import type { Phase, Point, ResolvedZone } from './types'

// Jugadores movidos a mano: hasta dónde pueden llegar y qué deja abierto un defensor fuera de su lugar.

const MARGIN = 1
/** Un defensor que se corre menos que esto sigue jugando su zona. */
const WINDOW_MIN = 3

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Antes del snap cada equipo se queda de su lado de la línea; después, cualquiera va a donde sea. */
export function clampPlayer(team: 'offense' | 'defense', phase: Phase, p: Point): Point {
  const min = phase === 'pre' && team === 'defense' ? 1 : VIEW_BOTTOM + MARGIN
  const max = phase === 'pre' && team === 'offense' ? -0.6 : VIEW_TOP - MARGIN
  return { x: between(p.x, MARGIN, FIELD_WIDTH - MARGIN), y: between(p.y, min, max) }
}

/** ¿La zona se quedó sola? Sí, si su defensor se corrió de su lugar y ya no está dentro de ella. */
export function leavesWindow(zone: ResolvedZone, spot: Point): boolean {
  const away = Math.hypot(spot.x - zone.drop.x, spot.y - zone.drop.y)
  const outside = ((spot.x - zone.center.x) / zone.rx) ** 2 + ((spot.y - zone.center.y) / zone.ry) ** 2 > 1
  return away >= WINDOW_MIN && outside
}
