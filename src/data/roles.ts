// Atajos para escribir asignaciones de forma legible en assignments.ts.
import type { AlignRule, Assignment, ReceiverRef, RelSide, Role, ZoneSpec } from '../engine/types'

export const RUSH: Role = { kind: 'rush' }
export const BLITZ: Role = { kind: 'blitz' }

export const zone = (type: ZoneSpec['type'], side: ZoneSpec['side'], slot?: ZoneSpec['slot']): Role => ({
  kind: 'zone',
  zone: { type, side, slot },
})

/** man('W2', 'FB', 'S4'): man sobre el #2 weak; si no hay, sobre el FB; si tampoco, sobre el #4 strong; si no hay nadie, blitz. */
export const man = (target: ReceiverRef, ...fallback: ReceiverRef[]): Role => ({
  kind: 'man',
  target,
  fallback: fallback.length ? fallback : undefined,
})

/** Igual que man(), pero si no hay nadie a quien cubrir se queda en el hole. */
export const manOrHole = (target: ReceiverRef, ...fallback: ReceiverRef[]): Role => ({
  kind: 'man',
  target,
  fallback,
  spare: { type: 'hole', side: 'M' },
})

// Reglas de alineación
export const onReceiver = (rec: ReceiverRef, leverage: number, depth: number): AlignRule => ({
  ref: 'receiver',
  rec,
  leverage,
  depth,
})
export const apex = (side: RelSide, depth: number): AlignRule => ({ ref: 'apex', side, depth })
export const tech = (t: number, side: RelSide, depth = 1): AlignRule => ({
  ref: 'tech',
  tech: t,
  side,
  depth,
})
export const overBall = (dx: number, depth: number, side?: RelSide): AlignRule => ({
  ref: 'ball',
  dx,
  side,
  depth,
})
export const onHash = (side: RelSide, dx: number, depth: number): AlignRule => ({
  ref: 'hash',
  side,
  dx,
  depth,
})

// Bloques que se repiten igual en los 6 frentes.

/** Cover 1: los CBs con leverage de afuera, porque la ayuda (el FS) está adentro. */
export const COVER1_BACKS: Record<string, Assignment> = {
  CB_S: { role: man('S1'), align: onReceiver('S1', 1, 5) },
  CB_W: { role: manOrHole('W1', 'S5'), align: onReceiver('W1', 1, 5) },
  FS: { role: zone('deepMiddle', 'M'), align: overBall(0, 13) },
}

/** Cover 3 Sky y Buzz: los CBs y el FS en los tercios. */
export const THIRDS: Record<string, Assignment> = {
  CB_S: { role: zone('deepThird', 'S'), align: onReceiver('S1', 1, 7) },
  CB_W: { role: zone('deepThird', 'W'), align: onReceiver('W1', 1, 7) },
  FS: { role: zone('deepThird', 'M'), align: overBall(0, 13) },
}

/** Cover 3 Cloud: el CB strong baja al flat; su tercio lo cubre un safety. */
export const CLOUD: Record<string, Assignment> = {
  ...THIRDS,
  CB_S: { role: zone('flat', 'S'), align: onReceiver('S1', 1, 5) },
}
