import { describe, expect, it } from 'vitest'
import { alignDefense } from './align'
import { buildQuestions, sameLook, type QuizConfig, type QuizSituation } from './quiz'
import { mirrorFormation } from './strength'
import { ASSIGNMENTS } from '../data/assignments'
import { COVERAGES } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { Hash } from './types'

function pool(fronts = ['4-3-4'], covers = COVERAGES.map((c) => c.id), formations = FORMATIONS.map((f) => f.id)) {
  const out: QuizSituation[] = []
  for (const frontId of fronts)
    for (const formationId of formations)
      for (const hash of ['L', 'M', 'R'] as Hash[])
        for (const flipped of [false, true]) {
          const front = FRONTS.find((f) => f.id === frontId)!
          const base = FORMATIONS.find((f) => f.id === formationId)!
          if (flipped && base.symmetric) continue
          const look = `${frontId}|${formationId}|${hash}|${flipped}`
          for (const coverageId of covers)
            out.push({
              key: `${look}|${coverageId}`,
              look,
              coverId: coverageId,
              snap: () => alignDefense(front, coverageId, ASSIGNMENTS[frontId][coverageId], flipped ? mirrorFormation(base) : base, hash),
            })
        }
  return out
}
const config = (patch: Partial<QuizConfig> = {}): QuizConfig => ({ kinds: ['cover', 'role', 'align'], count: 10, sameLookYards: 2, ...patch })
const all = pool(FRONTS.map((f) => f.id))
const byKey = new Map(all.map((s) => [s.key, s]))

describe('armar el Quiz', () => {
  it('la misma semilla da las mismas preguntas; otra semilla, otras', () => {
    expect(buildQuestions(pool(), config(), 7)).toEqual(buildQuestions(pool(), config(), 7))
    expect(buildQuestions(pool(), config(), 7)).not.toEqual(buildQuestions(pool(), config(), 8))
  })

  it('mezcla los tipos elegidos por partes iguales', () => {
    const kinds = buildQuestions(pool(), config({ count: 9 }), 3).map((q) => q.kind)
    for (const k of ['cover', 'role', 'align']) expect(kinds.filter((x) => x === k)).toHaveLength(3)
  })

  it('FAIL-04: ninguna situación se repite, y si no alcanzan salen menos', () => {
    const many = buildQuestions(pool(), config({ count: 50 }), 1)
    expect(new Set(many.map((q) => q.situation)).size).toBe(50)
    const few = buildQuestions(pool(['4-3-4'], ['cover-2'], ['shotgun-2x2']), config({ kinds: ['role'] }), 1)
    expect(few).toHaveLength(3)
  })

  it('"¿Qué cover es?" con un solo cover no da preguntas: no habría nada que elegir', () => {
    expect(buildQuestions(pool(['4-3-4'], ['cover-2']), config({ kinds: ['cover'] }), 1)).toEqual([])
  })
})

describe('las respuestas salen del motor', () => {
  const questions = buildQuestions(all, config({ count: 600 }), 11)

  it('¿Qué cover es?: el cover de la situación vale, y solo los que se ven igual también', () => {
    for (const q of questions.filter((x) => x.kind === 'cover')) {
      const s = byKey.get(q.situation)!
      expect(q.answers).toContain(s.coverId)
      expect(q.options).toEqual(COVERAGES.map((c) => c.id))
      for (const c of COVERAGES) {
        const other = byKey.get(`${s.look}|${c.id}`)!
        expect(q.answers.includes(c.id), `${q.situation} ${c.id}`).toBe(sameLook(s.snap(), other.snap(), 2))
      }
    }
  })

  it('¿Cuál es tu zona o tu hombre?: pregunta por un DB, con su responsabilidad y otras 2 o 3 distintas', () => {
    for (const q of questions.filter((x) => x.kind === 'role')) {
      const d = byKey.get(q.situation)!.snap().defense.find((x) => x.id === q.defenderId)!
      expect(d.group).toBe('DB')
      // La explicación entre paréntesis de los blitz no se muestra: diría cuál es la buena.
      expect(d.roleLabel.startsWith(q.answers[0])).toBe(true)
      expect(q.options).toContain(q.answers[0])
      expect(q.options.join()).not.toContain('no hay')
      expect(new Set(q.options).size).toBe(q.options.length)
      expect(q.options.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('¿Quién está mal alineado?: un LB o DB a 4 yd o más, sin encimarse y lejos de donde lo pondría otro cover', () => {
    for (const q of questions.filter((x) => x.kind === 'align')) {
      const s = byKey.get(q.situation)!
      const snap = s.snap()
      const d = snap.defense.find((x) => x.id === q.defenderId)!
      const away = (p: { x: number; y: number }) => Math.hypot(q.to!.x - p.x, q.to!.y - p.y)
      expect(d.group).not.toBe('DL')
      expect(q.answers).toEqual([d.id])
      expect(away(d.pre), q.situation).toBeGreaterThanOrEqual(4)
      for (const o of [...snap.defense.filter((x) => x.id !== d.id).map((x) => x.pre), ...snap.offense.map((p) => p.pos)]) {
        expect(away(o), q.situation).toBeGreaterThanOrEqual(2.2)
      }
      for (const c of COVERAGES) {
        const there = byKey.get(`${s.look}|${c.id}`)!.snap().defense.find((x) => x.id === d.id)!
        expect(away(there.pre), `${q.situation} ${c.id}`).toBeGreaterThan(2)
      }
    }
  })
})
