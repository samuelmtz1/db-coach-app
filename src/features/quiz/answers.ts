import { COVERAGES, COVER_FAMILIES } from '../../data/coverages'
import { defenderName } from '../../data/positions'
import type { QuizItem } from './pool'

/** Nombre de un cover o de su familia. */
export const coverName = (id: string) => [...COVERAGES, ...COVER_FAMILIES].find((c) => c.id === id)?.name ?? id

export const isCorrect = (item: QuizItem, answer: string) => item.answers.includes(answer)

/** La pregunta. En las de zona y alineación se dice el cover, como en el huddle. */
export function questionText(item: QuizItem): string {
  if (item.kind === 'cover') return '¿Qué cover es?'
  if (item.kind === 'align') return `${coverName(item.situation.coverageId)}: ¿quién está mal alineado?`
  const d = item.snap.defense.find((x) => x.id === item.defenderId)!
  return `${coverName(item.situation.coverageId)}, ${defenderName(d.id, d.pos)}: ¿cuál es tu zona o tu hombre?`
}

export function answerName(item: QuizItem, answer: string): string {
  if (item.kind === 'cover') return coverName(answer)
  const d = item.kind === 'align' && item.snap.defense.find((x) => x.id === answer)
  return d ? defenderName(d.id, d.pos) : answer
}
