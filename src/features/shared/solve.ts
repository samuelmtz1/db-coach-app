import { alignAgainst, alignDefense, MissingAssignmentError } from '../../engine/align'
import type { DefenseSnapshot, Moves, ResolvedOffense, Shape } from '../../engine/types'
import { adjustmentFor } from '../../data/adjustments'
import { ASSIGNMENTS } from '../../data/assignments'
import { COVERAGES } from '../../data/coverages'
import { FRONTS } from '../../data/fronts'
import { formationOf, type Situation } from './situation'

export type SolveResult = { ok: true; snap: DefenseSnapshot } | { ok: false; message: string }

const adjuster = (coverageId: string, on = false) => (on ? (shape: Shape) => adjustmentFor(coverageId, shape).adjustment : undefined)

/** Une los datos con el motor. Si la combinación no está cargada, regresa el aviso para la UI. */
export function solve(s: Situation, moves: Moves = {}): SolveResult {
  return guarded(s.frontId, s.coverageId, (front, coverageId) =>
    alignDefense(front, coverageId, ASSIGNMENTS[front.id]?.[coverageId], formationOf(s), s.hash, moves, adjuster(coverageId, s.adjusted)),
  )
}

/** Defensa contra una ofensiva ya colocada (whiteboard). */
export function solveAgainst(
  frontId: string,
  coverageId: string,
  offense: ResolvedOffense[],
  ball: number,
  moves: Moves = {},
  adjusted = false,
): SolveResult {
  return guarded(frontId, coverageId, (front, cid) =>
    alignAgainst(front, cid, ASSIGNMENTS[front.id]?.[cid], offense, ball, moves, adjuster(cid, adjusted)),
  )
}

function guarded(
  frontId: string,
  coverageId: string,
  run: (front: (typeof FRONTS)[number], coverageId: string) => DefenseSnapshot,
): SolveResult {
  const front = FRONTS.find((f) => f.id === frontId)!
  const coverage = COVERAGES.find((c) => c.id === coverageId)!
  try {
    return { ok: true, snap: run(front, coverage.id) }
  } catch (e) {
    if (e instanceof MissingAssignmentError) {
      return { ok: false, message: `${front.name} + ${coverage.name} todavía no está cargado.` }
    }
    return { ok: false, message: e instanceof Error ? e.message : 'Error desconocido al alinear la defensa.' }
  }
}
