import { describe, expect, it } from 'vitest'
import { alignDefense } from './align'
import { clampPlayer } from './moves'
import { ASSIGNMENTS } from '../data/assignments'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { Moves } from './types'

const snap = (cover: string, moves: Moves = {}, formationId = 'shotgun-2x2') =>
  alignDefense(FRONTS[0], cover, ASSIGNMENTS['4-3-4'][cover], FORMATIONS.find((f) => f.id === formationId)!, 'M', moves)
const def = (s: ReturnType<typeof snap>, id: string) => s.defense.find((d) => d.id === id)!
const off = (s: ReturnType<typeof snap>, id: string) => s.offense.find((p) => p.id === id)!

describe('mover antes del snap', () => {
  it('un defensor: cambia su alineación, no su responsabilidad ni su lugar después del snap', () => {
    const base = def(snap('cover-3-sky'), 'SS')
    const s = snap('cover-3-sky', { pre: { SS: { x: 30, y: 10 } } })
    expect(def(s, 'SS')).toMatchObject({ pre: { x: 30, y: 10 }, auto: base.pre, moved: true, roleLabel: base.roleLabel, spot: base.spot })
    expect(s.defense.filter((d) => d.moved).map((d) => d.id)).toEqual(['SS'])
  })

  it('un rusher rushea desde donde lo pusieron', () => {
    const de = def(snap('cover-3-sky', { pre: { DE_S: { x: 40, y: 3 } } }), 'DE_S')
    expect(de.spot).toEqual({ x: 40, y: 3 })
    expect(Math.hypot(de.post.x - 40, de.post.y - 3)).toBeCloseTo(3, 5)
  })

  it('un receptor: la defensa se ajusta a su nuevo lugar', () => {
    const base = snap('cover-3-sky')
    const s = snap('cover-3-sky', { pre: { Z: { x: 40, y: -1 } } })
    expect(off(s, 'Z').pos).toEqual({ x: 40, y: -1 })
    expect(def(base, 'CB_S').pre.x - def(s, 'CB_S').pre.x).toBeGreaterThan(5)
  })

  it('el RB abierto cuenta como receptor: cambia la strength', () => {
    const s = snap('cover-3-sky', { pre: { RB: { x: 3, y: -1 } } })
    expect(s.strength).toBe('L')
    expect(off(s, 'RB').backfield).toBe(false)
  })
})

describe('mover después del snap', () => {
  it('un defensor queda donde lo ponen y conserva el lugar correcto de su drop', () => {
    const base = def(snap('cover-3-sky'), 'FS')
    const s = snap('cover-3-sky', { post: { FS: { x: 40, y: 8 } } })
    expect(def(s, 'FS')).toMatchObject({ spot: { x: 40, y: 8 }, post: base.post, pre: base.pre, movedPost: true })
  })

  it('un receptor que corre no cambia la alineación de nadie', () => {
    const base = snap('cover-2')
    const s = snap('cover-2', { post: { Z: { x: 45, y: 18 } } })
    expect(off(s, 'Z')).toMatchObject({ pos: off(base, 'Z').pos, post: { x: 45, y: 18 } })
    expect(s.defense).toEqual(base.defense)
  })

  it('sin moverlos, cada quien está donde dice la regla', () => {
    const s = snap('cover-2')
    for (const d of s.defense) expect(d.spot).toEqual(d.kind === 'zone' ? d.post : d.pre)
    for (const p of s.offense) expect(p.post).toEqual(p.pos)
    expect(s.defense.some((d) => d.window)).toBe(false)
  })
})

describe('ventanas', () => {
  const window = (id: string, to: { x: number; y: number }, cover = 'cover-3-sky') => def(snap(cover, { post: { [id]: to } }), id).window

  it('el FS de Cover 3 que muerde hacia adelante o hacia un lado abre el centro', () => {
    expect(window('FS', { x: 26.7, y: 6 })).toBe(true)
    expect(window('FS', { x: 42, y: 13 })).toBe(true)
  })

  it('moverse un poco, o más hondo dentro de su zona, no abre nada', () => {
    expect(window('FS', { x: 28, y: 12 })).toBe(false)
    expect(window('FS', { x: 26.7, y: 20 })).toBe(false)
  })

  it('quien va en man o en rush no tiene zona que dejar', () => {
    expect(window('CB_S', { x: 20, y: 20 }, 'cover-0')).toBe(false)
  })

  it('moverlo antes del snap no abre una ventana: después del snap llega a su lugar', () => {
    expect(def(snap('cover-3-sky', { pre: { FS: { x: 45, y: 3 } } }), 'FS').window).toBe(false)
  })
})

describe('límites', () => {
  it('antes del snap cada quien de su lado de la línea; después, todo el campo', () => {
    expect(clampPlayer('offense', 'pre', { x: 60, y: 9 })).toEqual({ x: expect.closeTo(52.33, 1), y: -0.6 })
    expect(clampPlayer('defense', 'pre', { x: -4, y: -3 })).toEqual({ x: 1, y: 1 })
    expect(clampPlayer('offense', 'post', { x: 20, y: 15 })).toEqual({ x: 20, y: 15 })
    expect(clampPlayer('defense', 'post', { x: 20, y: -4 })).toEqual({ x: 20, y: -4 })
    expect(clampPlayer('defense', 'post', { x: 20, y: 40 })).toEqual({ x: 20, y: 25 })
  })
})
