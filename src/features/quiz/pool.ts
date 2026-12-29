import { buildQuestions, type Question, type QuizSituation } from '../../engine/quiz'
import type { DefenseSnapshot, Hash, Moves } from '../../engine/types'
import { familyOf } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { SAME_LOOK_YARDS } from '../../data/quiz'
import type { QuizSetup } from '../../store/quizStore'
import type { Situation } from '../shared/situation'
import { solve } from '../shared/solve'

const HASHES: Hash[] = ['L', 'M', 'R']

function snapOf(situation: Situation, moves?: Moves): DefenseSnapshot {
  const result = solve(situation, moves)
  if (!result.ok) throw new Error(result.message)
  return result.snap
}

/** Todas las situaciones que permite la configuración. El hash y el lado siempre entran completos. */
function situations({ fronts, covers, formations }: QuizSetup): Situation[] {
  return fronts.flatMap((frontId) =>
    FORMATIONS.filter((f) => formations.includes(f.id)).flatMap((f) =>
      HASHES.flatMap((hash) =>
        (f.symmetric ? [undefined] : [undefined, true]).flatMap((flipped) =>
          covers.map((coverageId) => ({ frontId, coverageId, formationId: f.id, hash, flipped })),
        ),
      ),
    ),
  )
}

export interface QuizItem extends Omit<Question, 'situation'> {
  situation: Situation
  /** La defensa que se pregunta, con el defensor movido si la pregunta es de alineación. */
  snap: DefenseSnapshot
}

export function quizItems(setup: QuizSetup, seed: number): QuizItem[] {
  const byKey = new Map<string, Situation>()
  const pool = situations(setup).map((s): QuizSituation => {
    const look = [s.frontId, s.formationId, s.hash, s.flipped ?? false].join('|')
    const key = `${look}|${s.coverageId}`
    byKey.set(key, s)
    return { key, look, coverId: setup.variants ? s.coverageId : familyOf(s.coverageId).id, snap: () => snapOf(s) }
  })
  return buildQuestions(pool, { kinds: setup.kinds, count: setup.count, sameLookYards: SAME_LOOK_YARDS }, seed).map((q) => {
    const situation = byKey.get(q.situation)!
    const snap = snapOf(situation, q.to && { pre: { [q.defenderId!]: q.to } })
    return { ...q, situation, snap }
  })
}
