import { describe, expect, it } from 'vitest'
import { alignAgainst, alignDefense } from './align'
import { resolveBoardOffense } from './board'
import { ballX } from './geometry'
import { mirrorFormation, placeOffense } from './strength'
import { ASSIGNMENTS } from '../data/assignments'
import { COVERAGES } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { Hash, ResolvedDefender } from './types'

const HASHES: Hash[] = ['L', 'M', 'R']
const formation = (id: string) => FORMATIONS.find((f) => f.id === id)!
const defense = (front: string, cover: string, form = 'shotgun-2x2', hash: Hash = 'M') =>
  alignDefense(FRONTS.find((f) => f.id === front)!, cover, ASSIGNMENTS[front][cover], formation(form), hash).defense
const who = (d: ResolvedDefender[], zone: string) => d.find((x) => x.zone?.id === zone)?.id
const under = (d: ResolvedDefender[]) => d.filter((x) => x.zone && x.zone.family !== 'deep').length
const rushers = (d: ResolvedDefender[]) => d.filter((x) => x.kind === 'rush' || x.kind === 'blitz').length

it('los 8 covers, con las tres variantes de Cover 3 en una familia', () => {
  expect(COVERAGES.map((c) => [c.id, c.family ?? c.id, c.variant])).toEqual([
    ['cover-0', 'cover-0', undefined],
    ['cover-1', 'cover-1', undefined],
    ['cover-2', 'cover-2', undefined],
    ['cover-3-sky', 'cover-3', 'Sky'],
    ['cover-3-buzz', 'cover-3', 'Buzz'],
    ['cover-3-cloud', 'cover-3', 'Cloud'],
    ['cover-4', 'cover-4', undefined],
    ['cover-6', 'cover-6', undefined],
  ])
})

// Quién hace el trabajo del SS en cada frente: el SS, o el híbrido donde no hay.
const STRONG_SAFETY: Record<string, string> = {
  '4-3-4': 'SS', '3-4-4': 'SS', '4-2-5': 'SS', '3-3-5': 'SS', '3-5-3': 'SPUR', '5-3-3': 'BANDIT',
}

describe('variantes de Cover 3', () => {
  for (const f of FRONTS) {
    const ss = STRONG_SAFETY[f.id]
    it(`${f.name} Sky: el ${ss} toma el curl/flat strong`, () => {
      const d = defense(f.id, 'cover-3-sky')
      expect(who(d, 'curlFlat-S')).toBe(ss)
      expect([who(d, 'deepThird-S'), who(d, 'deepThird-M'), who(d, 'deepThird-W')]).toEqual(['CB_S', 'FS', 'CB_W'])
    })

    it(`${f.name} Buzz: el ${ss} baja al hook/curl y un LB o el Nickel toma el curl/flat strong`, () => {
      const d = defense(f.id, 'cover-3-buzz')
      expect(d.find((x) => x.id === ss)!.zone!.id).toMatch(/^hookCurl-[SM]$/)
      const flat = d.find((x) => x.zone?.id === 'curlFlat-S')!
      expect(flat.id === 'NICKEL' || flat.group === 'LB', flat.id).toBe(true)
      expect([who(d, 'deepThird-S'), who(d, 'deepThird-M'), who(d, 'deepThird-W')]).toEqual(['CB_S', 'FS', 'CB_W'])
    })

    it(`${f.name} Cloud: el CB strong toma el flat y el ${ss} cubre su tercio`, () => {
      const d = defense(f.id, 'cover-3-cloud')
      expect(who(d, 'flat-S')).toBe('CB_S')
      expect([who(d, 'deepThird-S'), who(d, 'deepThird-M'), who(d, 'deepThird-W')]).toEqual([ss, 'FS', 'CB_W'])
      expect(who(d, 'curlFlat-S')).toBeUndefined()
    })

    it(`${f.name}: las tres variantes mandan a los mismos al rush y cubren el curl/flat weak`, () => {
      for (const v of ['sky', 'buzz', 'cloud']) {
        const d = defense(f.id, `cover-3-${v}`)
        expect(rushers(d), v).toBe(f.id === '5-3-3' ? 5 : 4)
        expect(under(d), v).toBe(f.id === '5-3-3' ? 3 : 4)
        expect(who(d, 'curlFlat-W'), v).toBeDefined()
      }
    })
  }
})

describe('Cover 1', () => {
  for (const f of FRONTS) {
    it(`${f.name}: FS solo al centro profundo; el que se queda sin hombre va al hole`, () => {
      for (const form of FORMATIONS) {
        for (const hash of HASHES) {
          const d = defense(f.id, 'cover-1', form.id, hash)
          const where = `${form.name} ${hash}`
          expect(d.filter((x) => x.zone?.family === 'deep').map((x) => x.id), where).toEqual(['FS'])
          expect(d.filter((x) => x.kind === 'man'), where).toHaveLength(5)
          // 5-3-3 manda 5 al rush: no le sobra nadie para el hole.
          expect(d.filter((x) => x.zone?.id === 'hole-M'), where).toHaveLength(f.id === '5-3-3' ? 0 : 1)
          expect(rushers(d), where).toBe(f.id === '5-3-3' ? 5 : 4)
        }
      }
    })
  }

  it('la ayuda está adentro: los CBs se paran por fuera; en Cover 0, por dentro', () => {
    const z = 53.33 - 6
    expect(defense('4-3-4', 'cover-1').find((d) => d.id === 'CB_S')!.pre.x).toBeGreaterThan(z)
    expect(defense('4-3-4', 'cover-0').find((d) => d.id === 'CB_S')!.pre.x).toBeLessThan(z)
  })
})

describe('Cover 0 y Cover 1: nadie queda libre', () => {
  const free = (d: ResolvedDefender[], offense: { id: string; eligible: boolean }[]) => {
    const covered = d.flatMap((x) => x.manTargetId ?? [])
    expect(new Set(covered).size).toBe(covered.length)
    return offense.filter((p) => p.eligible && !covered.includes(p.id)).map((p) => p.id)
  }

  it('en cada formación, de los dos lados y en los 3 hashes', () => {
    for (const f of FRONTS)
      for (const c of ['cover-0', 'cover-1'])
        for (const base of FORMATIONS)
          for (const form of [base, mirrorFormation(base)])
            for (const hash of HASHES) {
              const s = alignDefense(f, c, ASSIGNMENTS[f.id][c], form, hash)
              expect(free(s.defense, s.offense), `${f.name} ${c} ${form.name} ${hash}`).toEqual([])
            }
  })

  // En la pizarra el coach puede juntar receptores o meter tres backs.
  const ids = ['X', 'H', 'Y', 'Z', 'RB']
  const cases: [string, number[], number[], number][] = [
    ['4x1', [15, 12, 9, 6.5], [12], 0],
    ['4x0 con un back', [15, 12, 9, 6.5], [], 1],
    ['5x0', [16.5, 14, 11.5, 9, 6.5], [], 0],
    ['1x1 con tres backs', [15], [15], 3],
    ['2x0 con tres backs', [15, 8], [], 3],
  ]
  for (const [name, strong, weak, backs] of cases) {
    it(`Whiteboard ${name}`, () => {
      for (const f of FRONTS)
        for (const c of ['cover-0', 'cover-1'])
          for (const hash of HASHES)
            for (const side of [1, -1]) {
              const ball = ballX(hash)
              const spots = [
                ...strong.map((d) => ({ x: ball + side * d, y: -1 })),
                ...weak.map((d) => ({ x: ball - side * d, y: -1 })),
                ...[-2.5, 0, 2.5].slice(0, backs).map((dx) => ({ x: ball + dx, y: -6 })),
              ]
              const line = placeOffense(formation('empty'), hash).filter((p) => !p.eligible)
              const players = [...line, ...spots.map((pos, i) => ({ id: ids[i], label: ids[i], pos, eligible: true, lineman: false }))]
              const s = alignAgainst(f, c, ASSIGNMENTS[f.id][c], resolveBoardOffense(players, ball), ball)
              expect(free(s.defense, s.offense), `${f.name} ${c} ${hash} ${side}`).toEqual([])
            }
    })
  }
})
