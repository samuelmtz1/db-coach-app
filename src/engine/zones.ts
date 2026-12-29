import { FIELD_WIDTH, HASH_FROM_SIDELINE, resolveSide, sign, sidelineX } from './geometry'
import type { ResolvedZone, Side, ZoneFamily, ZoneSpec, ZoneType } from './types'

// Las zonas se dibujan como elipses (center, rx, ry) y cada una tiene un punto de drop
// al que llega el defensor después del snap. Las profundas se anclan al campo
// (tercios, mitades, cuartos); las de abajo, al sideline o al balón.

const FAMILY: Record<ZoneType, ZoneFamily> = {
  deepMiddle: 'deep',
  deepThird: 'deep',
  deepHalf: 'deep',
  deepQuarter: 'deep',
  hookCurl: 'hook',
  hole: 'hook',
  flat: 'flat',
  curlFlat: 'flat',
}

const NAME: Record<ZoneType, string> = {
  deepMiddle: 'Deep Middle',
  deepThird: 'Deep 1/3',
  deepHalf: 'Deep 1/2',
  deepQuarter: 'Deep 1/4',
  hookCurl: 'Hook/Curl',
  hole: 'Hole',
  flat: 'Flat',
  curlFlat: 'Curl/Flat',
}

const DEEP_Y = 19
const DEEP_RY = 7
const DEEP_DROP_Y = 13
// En Cover 2 las mitades caen más hondo: el que cubre el hole queda justo debajo del safety.
const HALF_DROP_Y = 15
// En Cover 1 el FS está solo: más hondo, con el del hole debajo.
const MIDDLE_DROP_Y = 16
// Un safety cae derecho desde donde se alineó, sin salirse de su zona (yardas desde su sideline).
const HALF_DROP_RANGE = [10, 20]
const QUARTER_DROP_RANGE = [17, 23]

export function zoneLabel(spec: ZoneSpec): string {
  const side = spec.side === 'M' ? '' : spec.side === 'S' ? ' Strong' : ' Weak'
  const slot = spec.slot ? (spec.slot === 'outside' ? ' (afuera)' : ' (adentro)') : ''
  return `${NAME[spec.type]}${side}${slot}`
}

/**
 * `alignX` = dónde se alinea el defensor que la juega.
 * `towardX` = dónde está el receptor hacia el que se recorre, si la zona lo pide.
 */
export function resolveZone(spec: ZoneSpec, strength: Side, ballX: number, alignX: number, towardX?: number): ResolvedZone {
  const side: Side | null = spec.side === 'M' ? null : resolveSide(spec.side, strength)
  const s = side ? sign(side) : 0
  // Distancia medida desde el sideline de ese lado hacia adentro.
  const fromSideline = (d: number) => (side ? sidelineX(side) - s * d : FIELD_WIDTH / 2)

  const straightBack = ([min, max]: number[]) =>
    fromSideline(Math.min(max, Math.max(min, Math.abs(alignX - (side ? sidelineX(side) : 0)))))

  let cx: number
  let cy: number
  let rx: number
  let ry: number
  let drop: { x: number; y: number }

  switch (spec.type) {
    case 'deepMiddle':
      cx = FIELD_WIDTH / 2
      ;[cy, rx, ry] = [DEEP_Y, FIELD_WIDTH / 3, DEEP_RY]
      drop = { x: cx, y: MIDDLE_DROP_Y }
      break
    case 'deepThird': {
      const third = FIELD_WIDTH / 3
      cx = side ? fromSideline(third / 2) : FIELD_WIDTH / 2
      ;[cy, rx, ry] = [DEEP_Y, third / 2, DEEP_RY]
      drop = { x: cx, y: DEEP_DROP_Y }
      break
    }
    case 'deepHalf': {
      const half = FIELD_WIDTH / 2
      cx = fromSideline(half / 2)
      ;[cy, rx, ry] = [DEEP_Y, half / 2, DEEP_RY]
      drop = { x: straightBack(HALF_DROP_RANGE), y: HALF_DROP_Y }
      break
    }
    case 'deepQuarter': {
      const q = FIELD_WIDTH / 4
      cx = fromSideline(spec.slot === 'inside' ? q * 1.5 : q / 2)
      ;[cy, rx, ry] = [DEEP_Y, q / 2, DEEP_RY]
      drop = { x: spec.slot === 'inside' ? straightBack(QUARTER_DROP_RANGE) : cx, y: DEEP_DROP_Y }
      break
    }
    case 'flat':
      cx = fromSideline(6)
      ;[cy, rx, ry] = [4, 6, 4]
      drop = { x: fromSideline(8), y: 5 }
      break
    case 'curlFlat': {
      // En el boundary hay menos espacio entre balón y sideline: el drop se recorre hacia afuera.
      const room = side ? Math.abs(ballX - sidelineX(side)) : FIELD_WIDTH / 2
      cx = fromSideline(HASH_FROM_SIDELINE / 2)
      ;[cy, rx, ry] = [6.5, HASH_FROM_SIDELINE / 2, 5.5]
      drop = { x: fromSideline(Math.min(12, room / 2)), y: 9 }
      break
    }
    case 'hookCurl':
      cx = ballX + s * 4.5
      ;[cy, rx, ry] = [9, 4, 4]
      drop = { x: ballX + s * 4.5, y: 10 }
      break
    case 'hole':
      cx = ballX
      ;[cy, rx, ry] = [11, 4, 4]
      drop = { x: ballX, y: 11 }
      break
  }

  if (spec.toward && towardX !== undefined) {
    const shift = (towardX - drop.x) * spec.toward.pull
    cx += shift
    drop = { ...drop, x: drop.x + shift }
  }

  return {
    id: `${spec.type}-${spec.side}${spec.slot ? `-${spec.slot}` : ''}`,
    type: spec.type,
    side: spec.side,
    slot: spec.slot,
    family: FAMILY[spec.type],
    label: zoneLabel(spec),
    center: { x: cx, y: cy },
    rx,
    ry,
    drop,
  }
}
