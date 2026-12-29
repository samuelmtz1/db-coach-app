import type { Hash } from '../../engine/types'
import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { isRecord } from '../../storage'

/** Frente + cover + formación + hash: todo lo que define un diagrama. */
export interface Situation {
  frontId: string
  coverageId: string
  formationId: string
  hash: Hash
}

export const INITIAL_SITUATION: Situation = {
  frontId: '4-3-4',
  coverageId: 'cover-3',
  formationId: 'shotgun-2x2',
  hash: 'M',
}

export const isHash = (x: unknown): x is Hash => x === 'L' || x === 'M' || x === 'R'

const known = (list: { id: string; available: boolean }[], id: unknown, initial: string): string =>
  list.find((x) => x.id === id && x.available)?.id ?? initial

/**
 * Situación que esta versión puede dibujar. Un id desconocido (guardado por otra versión)
 * regresa al valor inicial; los demás se conservan.
 */
export function sanitizeSituation(saved: unknown): Situation {
  const s = isRecord(saved) ? saved : {}
  return {
    frontId: known(FRONTS, s.frontId, INITIAL_SITUATION.frontId),
    coverageId: known(COVERAGES, s.coverageId, INITIAL_SITUATION.coverageId),
    formationId: known(FORMATIONS, s.formationId, INITIAL_SITUATION.formationId),
    hash: isHash(s.hash) ? s.hash : INITIAL_SITUATION.hash,
  }
}
