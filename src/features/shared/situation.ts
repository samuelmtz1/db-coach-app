import { mirrorFormation } from '../../engine/strength'
import type { Formation, Hash } from '../../engine/types'
import { COVERAGES, currentCover } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { isRecord } from '../../storage'

/** Frente + cover + formación + hash: todo lo que define un diagrama. */
export interface Situation {
  frontId: string
  coverageId: string
  formationId: string
  hash: Hash
  /** La formación hacia el otro lado. Si falta, como viene en los datos (receptores o TE a la derecha). */
  flipped?: boolean
  /** Con el ajuste contra Trips o Bunch, si esa formación lo tiene. Si falta, en Base. */
  adjusted?: boolean
}

export const INITIAL_SITUATION: Situation = {
  frontId: '4-3-4',
  coverageId: 'cover-3-sky',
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
  const frontId = known(FRONTS, s.frontId, INITIAL_SITUATION.frontId)
  return {
    frontId,
    coverageId: known(COVERAGES, currentCover(s.coverageId, frontId), INITIAL_SITUATION.coverageId),
    formationId: known(FORMATIONS, s.formationId, INITIAL_SITUATION.formationId),
    hash: isHash(s.hash) ? s.hash : INITIAL_SITUATION.hash,
    ...(s.flipped === true ? { flipped: true } : {}),
    ...(s.adjusted === true ? { adjusted: true } : {}),
  }
}

/** Solo los campos de la situación, para guardarla o copiarla de un lugar a otro. */
export const pickSituation = ({ frontId, coverageId, formationId, hash, flipped, adjusted }: Situation): Situation => ({
  frontId,
  coverageId,
  formationId,
  hash,
  flipped,
  adjusted,
})

/** La formación que se dibuja, ya hacia su lado. */
export function formationOf({ formationId, flipped }: Pick<Situation, 'formationId' | 'flipped'>): Formation {
  const formation = FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0]
  return flipped && !formation.symmetric ? mirrorFormation(formation) : formation
}
