import { describe, expect, it } from 'vitest'
import { classifyShape, shapeKind } from './adjust'
import { alignDefense } from './align'
import { resolveBoardOffense } from './board'
import { ballX } from './geometry'
import { mirrorFormation, placeOffense } from './strength'
import { ADJUSTMENTS, adjustmentFor } from '../data/adjustments'
import { ASSIGNMENTS } from '../data/assignments'
import { COVERAGES } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { DefenseSnapshot, Formation, Front, Hash, Shape } from './types'

const HASHES: Hash[] = ['L', 'M', 'R']
const formation = (id: string) => FORMATIONS.find((f) => f.id === id)!
const adjust = (cover: string) => (shape: Shape) => adjustmentFor(cover, shape).adjustment
const base = (f: Front, c: string, form: Formation, hash: Hash) => alignDefense(f, c, ASSIGNMENTS[f.id][c], form, hash)
const adjusted = (f: Front, c: string, form: Formation, hash: Hash) =>
  alignDefense(f, c, ASSIGNMENTS[f.id][c], form, hash, {}, adjust(c))

describe('qué formación es, por posiciones', () => {
  it('las 9 formaciones, de los dos lados y en los 3 hashes', () => {
    const expected: Record<string, string | null> = {
      'shotgun-2x2': null, 'shotgun-3x1': 'trips', trips: 'trips', bunch: 'bunch', 'trips-te': 'trips',
      empty: 'trips', ace: null, stack: null, 'pro-i': null,
    }
    for (const f of FORMATIONS)
      for (const form of [f, mirrorFormation(f)])
        for (const hash of HASHES)
          expect(shapeKind(classifyShape(placeOffense(form, hash), ballX(hash))), `${f.name} ${hash}`).toBe(expected[f.id])
  })

  it('en la pizarra, juntar a los tres de Trips los vuelve Bunch', () => {
    const together = placeOffense(formation('trips'), 'M').map((p) =>
      p.id === 'Z' ? { ...p, pos: { x: p.pos.x - 3, y: -1 } } : p.id === 'Y' ? { ...p, pos: { x: p.pos.x + 1, y: -2.5 } } : p,
    )
    expect(shapeKind(classifyShape(resolveBoardOffense(together, ballX('M')), ballX('M')))).toBe('bunch')
  })
})

describe('qué ajuste toca', () => {
  const trips: Shape = { strong: 3, weak: 1, backs: 1, bunch: false }
  const bunch: Shape = { ...trips, bunch: true }

  it('cada cover tiene ajuste contra Bunch; contra Trips, todos menos los de man', () => {
    for (const c of COVERAGES) {
      expect(adjustmentFor(c.id, bunch).adjustment, c.name).toBeDefined()
      expect(Boolean(adjustmentFor(c.id, trips).adjustment), c.name).toBe(!['cover-0', 'cover-1'].includes(c.id))
    }
  })

  it('sin ajuste, dice por qué', () => {
    expect(adjustmentFor('cover-3-sky', { strong: 2, weak: 2, backs: 1, bunch: false }).reason).toMatch(/3 receptores de un lado/)
    expect(adjustmentFor('cover-1', trips).reason).toMatch(/Cover 1 no cambia contra Trips/)
  })
})

describe('cada ajuste contra su base', () => {
  const cases = COVERAGES.flatMap((c) => FORMATIONS.filter((f) => ['trips', 'bunch', 'trips-te', 'shotgun-3x1', 'empty'].includes(f.id)).map((f) => ({ c, f })))

  for (const { c, f } of cases) {
    it(`${c.name} contra ${f.name}: cada regla encuentra a su defensor en los 6 frentes, y solo ellos cambian`, () => {
      for (const front of FRONTS)
        for (const form of [f, mirrorFormation(f)])
          for (const hash of HASHES) {
            const a = base(front, c.id, form, hash)
            const b = adjusted(front, c.id, form, hash)
            const where = `${front.name} ${hash}`
            if (!b.adjustment) {
              expect(b.defense, where).toEqual(a.defense)
              continue
            }
            const changed = b.defense.filter((d) => d.note)
            expect(changed, where).toHaveLength(b.adjustment.rules.length)
            for (const d of b.defense) {
              const before = a.defense.find((x) => x.id === d.id)!
              expect(d.roleLabel, `${d.id} ${where}`).toBe(before.roleLabel)
              if (!d.note) {
                expect(d.zone, `${d.id} ${where}`).toEqual(before.zone)
                // Solo se hace a un lado si el ajuste le puso a alguien encima.
                expect(Math.hypot(d.pre.x - before.pre.x, d.pre.y - before.pre.y), `${d.id} ${where}`).toBeLessThan(1.6)
              } else {
                const moved = Math.hypot(d.pre.x - before.pre.x, d.pre.y - before.pre.y) + Math.hypot(d.spot.x - before.spot.x, d.spot.y - before.spot.y)
                expect(moved > 0.2 || d.help !== undefined, `${d.id} ${where} no cambia nada`).toBe(true)
              }
            }
          }
    })
  }

  it('con ajuste: 11 defensores sin encimarse antes ni después, y nadie libre en man', () => {
    const near = (s: DefenseSnapshot, at: 'pre' | 'spot') => {
      for (let i = 0; i < 11; i++)
        for (let j = i + 1; j < 11; j++) {
          const [a, b] = [s.defense[i], s.defense[j]]
          if (Math.hypot(a[at].x - b[at].x, a[at].y - b[at].y) < 2.1) return `${a.id}-${b.id} ${at}`
        }
      return null
    }
    for (const { c, f } of cases)
      for (const front of FRONTS)
        for (const form of [f, mirrorFormation(f)])
          for (const hash of HASHES) {
            const s = adjusted(front, c.id, form, hash)
            expect(near(s, 'pre') ?? near(s, 'spot'), `${front.name} ${c.name} ${form.name} ${hash}`).toBeNull()
            if (c.id === 'cover-0' || c.id === 'cover-1') expect(new Set(s.defense.flatMap((d) => d.manTargetId ?? [])).size).toBe(5)
          }
  })
})

describe('qué hace cada ajuste', () => {
  const f = FRONTS[0]
  const both = (c: string, form: string) => {
    const [a, b] = [base(f, c, formation(form), 'M'), adjusted(f, c, formation(form), 'M')]
    const get = (s: DefenseSnapshot, id: string) => s.defense.find((d) => d.id === id)!
    return (id: string) => ({ before: get(a, id), after: get(b, id) })
  }

  it('Cover 3 contra Trips: los underneath se recorren hacia el #3', () => {
    const at = both('cover-3-sky', 'trips')
    for (const id of ['MIKE', 'WILL']) expect(at(id).after.spot.x - at(id).before.spot.x, id).toBeGreaterThan(2)
  })

  it('Cover 2 contra Trips: el Mike corre con el #3; contra Bunch, el safety ensancha y el CB sigue en el flat', () => {
    expect(both('cover-2', 'trips')('MIKE').after.help).toMatchObject({ kind: 'carry', to: ['Y'] })
    const at = both('cover-2', 'bunch')
    expect(at('SS').after.pre.x).toBeGreaterThan(at('SS').before.pre.x + 1)
    expect(at('CB_S').after.zone!.id).toBe('flat-S')
  })

  it('Cover 4 y 6 contra Trips: el safety weak ayuda con el #3 (Poach); contra Bunch, los quarters más hondos', () => {
    for (const c of ['cover-4', 'cover-6']) {
      expect(both(c, 'trips')('FS').after.help).toMatchObject({ kind: 'poach', to: ['Y'] })
      const at = both(c, 'bunch')
      for (const id of ['CB_S', 'SS']) expect(at(id).after.pre.y, `${c} ${id}`).toBeGreaterThan(at(id).before.pre.y + 1)
    }
  })

  it('Cover 0 y 1 contra Bunch: in/out entre los tres, sin cambiar de hombre en el papel', () => {
    for (const c of ['cover-0', 'cover-1']) {
      const s = adjusted(f, c, formation('bunch'), 'M')
      expect(s.defense.filter((d) => d.note).map((d) => d.manTargetId).sort()).toEqual(['H', 'Y', 'Z'])
      expect(s.defense.filter((d) => d.help?.kind === 'inOut')).toHaveLength(2)
    }
  })
})

it('los ajustes y sus reglas tienen id único y texto', () => {
  expect(new Set(ADJUSTMENTS.map((a) => a.id)).size).toBe(ADJUSTMENTS.length)
  for (const a of ADJUSTMENTS) {
    expect(new Set(a.rules.map((r) => r.id)).size, a.id).toBe(a.rules.length)
    for (const text of [a.title, a.explain, ...a.rules.map((r) => r.note)]) expect(text.length).toBeGreaterThan(10)
  }
})
