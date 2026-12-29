import { describe, expect, it } from 'vitest'
import { answerName } from './answers'
import { quizItems } from './pool'
import type { QuizSetup } from '../../store/quizStore'

const setup = (patch: Partial<QuizSetup> = {}): QuizSetup => ({
  fronts: ['4-3-4'],
  covers: ['cover-2', 'cover-3-sky', 'cover-3-buzz', 'cover-3-cloud'],
  formations: ['shotgun-2x2', 'trips'],
  kinds: ['cover'],
  count: 20,
  clock: 0,
  teams: false,
  variants: false,
  ...patch,
})

describe('"¿Qué cover es?" con variantes', () => {
  it('se contesta con el nombre de la familia', () => {
    const items = quizItems(setup(), 5)
    expect(items.length).toBeGreaterThan(5)
    for (const item of items) {
      expect(item.options.map((o) => answerName(item, o))).toEqual(['Cover 2', 'Cover 3'])
      const own = item.situation.coverageId === 'cover-2' ? 'Cover 2' : 'Cover 3'
      expect(item.answers.map((a) => answerName(item, a))).toContain(own)
      expect(new Set(item.answers).size).toBe(item.answers.length)
    }
  })

  it('si se pide la variante, cada una es una respuesta', () => {
    for (const item of quizItems(setup({ variants: true }), 5)) {
      expect(item.options.map((o) => answerName(item, o))).toEqual(['Cover 2', 'Cover 3 Sky', 'Cover 3 Buzz', 'Cover 3 Cloud'])
      expect(item.answers).toContain(item.situation.coverageId)
    }
  })

  it('con una sola familia no hay nada que elegir, salvo que se pida la variante', () => {
    const covers = ['cover-3-sky', 'cover-3-buzz']
    expect(quizItems(setup({ covers }), 5)).toEqual([])
    expect(quizItems(setup({ covers, variants: true }), 5).length).toBeGreaterThan(0)
  })

  it('todo se pregunta en Base', () => {
    for (const item of quizItems(setup(), 5)) expect(item.snap.adjustment).toBeUndefined()
  })
})
