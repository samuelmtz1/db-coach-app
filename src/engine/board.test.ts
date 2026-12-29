import { describe, expect, it } from 'vitest'
import { alignAgainst, alignDefense } from './align'
import { distToPolyline, outwardSign, resolveBoardOffense, routeOffsets } from './board'
import { ballX } from './geometry'
import { placeOffense } from './strength'
import { ASSIGNMENTS } from '../data/assignments'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import { ROUTES } from '../data/routes'
import type { Hash } from './types'

const HASHES: Hash[] = ['L', 'M', 'R']
const toBoard = (formationId: string, hash: Hash) =>
  placeOffense(FORMATIONS.find((f) => f.id === formationId)!, hash).map((p) => ({
    id: p.id,
    label: p.label,
    pos: p.pos,
    eligible: p.eligible,
    lineman: p.lineman,
  }))

describe('resolveBoardOffense', () => {
  for (const f of FORMATIONS) {
    for (const hash of HASHES) {
      it(`${f.name} (hash ${hash}): reconoce a los mismos backs que la plantilla`, () => {
        const placed = placeOffense(f, hash)
        const board = resolveBoardOffense(toBoard(f.id, hash), ballX(hash))
        expect(board.map((p) => [p.id, p.backfield])).toEqual(placed.map((p) => [p.id, p.backfield]))
      })
    }
  }

  it('sin mover a nadie, la defensa sale igual que en Coberturas', () => {
    const front = FRONTS.find((f) => f.id === '4-3-4')!
    const formation = FORMATIONS.find((f) => f.id === 'shotgun-3x1')!
    const a = alignDefense(front, 'cover-3-sky', ASSIGNMENTS['4-3-4']['cover-3-sky'], formation, 'L')
    const b = alignAgainst(front, 'cover-3-sky', ASSIGNMENTS['4-3-4']['cover-3-sky'], resolveBoardOffense(toBoard('shotgun-3x1', 'L'), ballX('L')), ballX('L'))
    expect(b.defense.map((d) => d.pre)).toEqual(a.defense.map((d) => d.pre))
  })

  it('abrir al RB lo vuelve receptor y la strength cambia', () => {
    const ball = ballX('M')
    const players = toBoard('shotgun-2x2', 'M').map((p) => (p.id === 'RB' ? { ...p, pos: { x: 8, y: -1 } } : p))
    const off = resolveBoardOffense(players, ball)
    expect(off.find((p) => p.id === 'RB')!.backfield).toBe(false)
    const front = FRONTS.find((f) => f.id === '4-3-4')!
    const snap = alignAgainst(front, 'cover-3-sky', ASSIGNMENTS['4-3-4']['cover-3-sky'], off, ball)
    expect(snap.strength).toBe('L')
  })
})

describe('rutas', () => {
  it('son 12, con ids únicos', () => {
    expect(ROUTES).toHaveLength(12)
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(12)
  })

  it('un Out abre hacia el sideline del receptor en los dos lados', () => {
    const out = ROUTES.find((r) => r.id === 'out')!
    const ball = ballX('M')
    const left = routeOffsets(out, { x: 6, y: -1 }, ball)
    const right = routeOffsets(out, { x: 47, y: -1 }, ball)
    expect(left.at(-1)!.x).toBeLessThan(0)
    expect(right.at(-1)!.x).toBeGreaterThan(0)
    // Cruza a 10 yd de la LOS sin importar dónde arranca.
    expect(-1 + left.at(-1)!.y).toBeCloseTo(10)
  })

  it('las rutas nunca salen del campo', () => {
    const ball = ballX('L')
    for (const r of ROUTES) {
      for (const start of [{ x: 1, y: -1 }, { x: 52, y: -1 }]) {
        for (const o of routeOffsets(r, start, ball)) {
          expect(start.x + o.x).toBeGreaterThanOrEqual(0.5)
          expect(start.x + o.x).toBeLessThanOrEqual(52.9)
        }
      }
    }
  })

  it('outwardSign y distToPolyline', () => {
    expect(outwardSign({ x: 30, y: 0 }, 26.6)).toBe(1)
    expect(outwardSign({ x: 10, y: 0 }, 26.6)).toBe(-1)
    expect(distToPolyline({ x: 1, y: 1 }, [{ x: 0, y: 0 }, { x: 2, y: 0 }])).toBeCloseTo(1)
    expect(distToPolyline({ x: 0, y: 0 }, [])).toBe(Infinity)
  })
})

describe('Cover 0 con 4 o 5 receptores de un lado', () => {
  // Distancia al balón de cada receptor, de afuera hacia adentro. Los 5 elegibles son X, H, Y, Z y RB.
  const cases = [
    { name: '4x1', strong: [15, 12, 9, 6.5], weak: [12], back: false },
    { name: '4 de un lado más RB', strong: [15, 12, 9, 6.5], weak: [], back: true },
    { name: '5x0', strong: [16.5, 14, 11.5, 9, 6.5], weak: [], back: false },
  ]
  const ids = ['X', 'H', 'Y', 'Z', 'RB']

  for (const c of cases) {
    for (const f of FRONTS) {
      it(`${f.name} contra ${c.name}: nadie libre ni con doble cobertura`, () => {
        for (const hash of HASHES) {
          for (const side of [1, -1]) {
            const ball = ballX(hash)
            const spots = [
              ...c.strong.map((d) => ({ x: ball + side * d, y: -1 })),
              ...c.weak.map((d) => ({ x: ball - side * d, y: -1 })),
              ...(c.back ? [{ x: ball - 2, y: -5 }] : []),
            ]
            const players = toBoard('empty', hash)
              .filter((p) => !p.eligible)
              .concat(spots.map((pos, i) => ({ id: ids[i], label: ids[i], pos, eligible: true, lineman: false })))
            const s = alignAgainst(f, 'cover-0', ASSIGNMENTS[f.id]['cover-0'], resolveBoardOffense(players, ball), ball)
            const covered = s.defense.flatMap((d) => d.manTargetId ?? [])
            expect(covered.sort(), `${hash} ${side}`).toEqual([...ids].sort())
            const onFourth = s.defense.find((d) => d.manTargetId === ids[3])!
            expect(onFourth.roleLabel).toBe('Man #4 Strong')
          }
        }
      })
    }
  }
})
