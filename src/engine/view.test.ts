import { describe, expect, it } from 'vitest'
import { alignDefense } from './align'
import { concealSnapshot } from './conceal'
import { dimmedBy, focusView, FULL_VIEW } from './focus'
import { placeZoneLabels } from './labels'
import { mirrorFormation, placeOffense } from './strength'
import { FIELD_WIDTH } from './geometry'
import { ASSIGNMENTS } from '../data/assignments'
import { COVERAGES } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { DefenseSnapshot, Formation, Hash } from './types'

const HASHES: Hash[] = ['L', 'M', 'R']
const formation = (id: string) => FORMATIONS.find((f) => f.id === id)!

function each(run: (s: DefenseSnapshot, where: string, f: Formation) => void, fronts = FRONTS) {
  for (const front of fronts)
    for (const c of COVERAGES)
      for (const base of FORMATIONS)
        for (const f of base.symmetric ? [base] : [base, mirrorFormation(base)])
          for (const hash of HASHES)
            run(alignDefense(front, c.id, ASSIGNMENTS[front.id][c.id], f, hash), `${front.name} ${c.name} ${f.name} ${hash} ${f === base ? '' : 'volteada'}`, f)
}

describe('lado de la formación', () => {
  it('los tres receptores de Trips pasan a la izquierda y X a la derecha, con el balón en el mismo hash', () => {
    const off = placeOffense(mirrorFormation(formation('trips')), 'L')
    const x = (id: string) => off.find((p) => p.id === id)!.pos.x
    expect(x('C')).toBeCloseTo(160 / 9, 5)
    for (const id of ['Z', 'H', 'Y']) expect(x(id)).toBeLessThan(x('C'))
    expect(x('X')).toBeCloseTo(FIELD_WIDTH - 6, 5)
  })

  it('solo Shotgun 2x2 y Stack no tienen lado', () => {
    expect(FORMATIONS.filter((f) => f.symmetric).map((f) => f.id)).toEqual(['shotgun-2x2', 'stack'])
  })

  it('volteada: 11 defensores sin encimarse antes ni después del snap, sin zona ni receptor repetidos', () => {
    each((s, where) => {
      expect(s.defense).toHaveLength(11)
      for (const at of [s.defense.map((d) => d.pre), s.defense.map((d) => d.spot)]) {
        for (let i = 0; i < 11; i++)
          for (let j = i + 1; j < 11; j++) {
            const d = Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y)
            if (d < 2.1) expect(d, `${s.defense[i].id}-${s.defense[j].id} ${where}`).toBeGreaterThanOrEqual(2.1)
          }
      }
      const once = (ids: (string | undefined)[]) => expect(new Set(ids).size, where).toBe(ids.length)
      once(s.defense.filter((d) => d.zone).map((d) => d.zone!.id))
      once(s.defense.filter((d) => d.manTargetId).map((d) => d.manTargetId))
    })
  })
})

describe('respuesta oculta', () => {
  it('lo que llega a la pantalla no trae responsabilidad, zona, híbrido, receptor ni regla de alineación', () => {
    each((s, where) => {
      const hidden = concealSnapshot(s)
      for (const d of hidden.defense) expect(Object.keys(d).sort(), where).toEqual(['auto', 'group', 'id', 'moved', 'pos', 'pre'])
    })
  })

  it('dos covers del mismo frente solo difieren en dónde se para cada quien', () => {
    for (const front of FRONTS) {
      const shape = (c: string) =>
        concealSnapshot(alignDefense(front, c, ASSIGNMENTS[front.id][c], formation('shotgun-2x2'), 'M')).defense.map((d) => [d.id, d.pos, d.group, d.moved])
      for (const c of COVERAGES) expect(shape(c.id), `${front.name} ${c.name}`).toEqual(shape('cover-3-sky'))
    }
  })
})

describe('enfocar un lado', () => {
  const at = (id: string, hash: Hash = 'M') => alignDefense(FRONTS[0], 'cover-3-sky', ASSIGNMENTS['4-3-4']['cover-3-sky'], formation(id), hash)

  it('agranda 1.29 veces en Shotgun y 1.21 en Pro/I, con la misma proporción del campo', () => {
    for (const side of ['S', 'W'] as const) {
      expect(FULL_VIEW.h / focusView(at('shotgun-2x2'), side).h).toBeCloseTo(1.29, 2)
      expect(FULL_VIEW.h / focusView(at('pro-i'), side).h).toBeCloseTo(1.21, 2)
      const v = focusView(at('trips'), side)
      expect(v.w / v.h).toBeCloseTo(FULL_VIEW.w / FULL_VIEW.h, 8)
    }
  })

  it('los defensores de ese lado y los del balón se ven completos y sin atenuar; ningún back queda cortado', () => {
    each((s, where) => {
      for (const side of ['S', 'W'] as const) {
        const v = focusView(s, side)
        const dimmed = dimmedBy(s, side)!
        for (const d of s.defense.filter((x) => !dimmed.has(x.id))) {
          for (const p of [d.pre, d.spot]) {
            const ok = p.x - 1.2 >= v.x && p.x + 1.2 <= v.x + v.w && p.y + 1.2 <= v.top && p.y - 1.2 >= v.top - v.h
            if (!ok) expect.fail(`${d.id} fuera de la vista ${side}, ${where}`)
          }
        }
        for (const o of s.offense.filter((p) => p.backfield)) expect(o.pos.y - 1, where).toBeGreaterThanOrEqual(v.top - v.h)
      }
    })
  })

  it.each(FRONTS)('$name: los nombres de sus zonas quedan completos dentro de la vista, también con letra de TV', (front) => {
    each((s, where) => {
      for (const side of ['S', 'W'] as const) {
        const view = focusView(s, side)
        const dimmed = dimmedBy(s, side)!
        for (const size of [0.95, 1.35]) {
          for (const l of placeZoneLabels(s, { view, size }).filter((x) => !dimmed.has(x.id))) {
            const halfW = (l.text.length * 0.38 * size) / 2
            const ok = l.at.y + size / 2 <= view.top && l.at.x - halfW >= view.x && l.at.x + halfW <= view.x + view.w
            if (!ok) expect.fail(`${l.text} cortado en ${side} (${size}), ${where}`)
          }
        }
      }
    }, [front])
  })

  it('Solo DBs atenúa a la línea y a los LBs, y cuenta al híbrido cuando la respuesta se ve', () => {
    const s = alignDefense(FRONTS.find((f) => f.id === '5-3-3')!, 'cover-2', ASSIGNMENTS['5-3-3']['cover-2'], formation('trips'), 'M')
    const lit = (x: Parameters<typeof dimmedBy>[0]) => x.defense.filter((d) => !dimmedBy(x, 'DB')!.has(d.id)).map((d) => d.id).sort()
    expect(lit(s)).toEqual(['BANDIT', 'CB_S', 'CB_W', 'FS'])
    expect(lit(concealSnapshot(s))).toEqual(['CB_S', 'CB_W', 'FS'])
  })
})
