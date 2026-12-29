import type { DefenseSnapshot, HiddenSnapshot, ResolvedDefender } from './types'

/**
 * La defensa sin la respuesta. Lo que delata el cover se quita aquí, antes de llegar a la pantalla:
 * lo que no llega no se puede dibujar ni leer en voz alta por error.
 */
export function concealSnapshot({ ball, strength, strengthReason, offense, defense }: DefenseSnapshot): HiddenSnapshot {
  return {
    ball,
    strength,
    strengthReason,
    offense,
    defense: defense.map(({ id, pos, group, pre, auto, moved }) => ({ id, pos, group, pre, auto, moved })),
  }
}

export const isShown = (d: object): d is ResolvedDefender => 'kind' in d
