import { describe, expect, it } from 'vitest'
import { alignDefense } from './align'
import { FIELD_WIDTH, VIEW_TOP } from './geometry'
import { placeZoneLabels } from './labels'
import { ASSIGNMENTS } from '../data/assignments'
import { COVERAGES } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import type { Hash } from './types'

/** Ancho real en yardas, medido en Chrome con Barlow Condensed 700 a 0.95 yd (2026-12-28). */
const WIDTH: Record<string, number> = {
  'Deep 1/3': 2.97,
  'Deep 1/3 Strong': 5.43,
  'Deep 1/3 Weak': 5.03,
  'Deep 1/2 Strong': 5.43,
  'Deep 1/2 Weak': 5.03,
  'Deep 1/4 Strong (afuera)': 8.53,
  'Deep 1/4 Strong (adentro)': 8.94,
  'Deep 1/4 Weak (afuera)': 8.13,
  'Deep 1/4 Weak (adentro)': 8.54,
  'Hook/Curl': 3.46,
  'Hook/Curl Strong': 5.91,
  'Hook/Curl Weak': 5.52,
  Hole: 1.49,
  'Flat Strong': 3.75,
  'Flat Weak': 3.36,
  'Curl/Flat Strong': 5.51,
  'Curl/Flat Weak': 5.12,
}
const HEIGHT = 0.95

describe('nombres de zona', () => {
  for (const front of FRONTS) {
    for (const c of COVERAGES.filter((x) => x.id !== 'cover-0')) {
      it(`${front.name} + ${c.name}: ninguno tapa a un jugador ni a otro nombre, en 6 formaciones × 3 hashes`, () => {
        for (const formation of FORMATIONS) {
          for (const hash of ['L', 'M', 'R'] as Hash[]) {
            const where = `${formation.name} hash ${hash}`
            const snap = alignDefense(front, c.id, ASSIGNMENTS[front.id][c.id], formation, hash)
            const labels = placeZoneLabels(snap)
            expect(labels.map((l) => l.text).sort(), where).toEqual(snap.defense.flatMap((d) => d.zone?.label ?? []).sort())

            const players = [
              ...snap.defense.map((d) => ({ id: d.id, at: d.kind === 'zone' ? d.post : d.pre, r: 1.2 })),
              ...snap.offense.map((o) => ({ id: o.id, at: o.pos, r: o.lineman ? 0.91 : 1.06 })),
            ]
            for (const l of labels) {
              const halfW = WIDTH[l.text] / 2
              expect(l.at.x - halfW, `${l.text} ${where}`).toBeGreaterThanOrEqual(0)
              expect(l.at.x + halfW, `${l.text} ${where}`).toBeLessThanOrEqual(FIELD_WIDTH)
              expect(l.at.y + HEIGHT / 2, `${l.text} ${where}`).toBeLessThanOrEqual(VIEW_TOP)
              for (const p of players) {
                const dx = Math.max(0, Math.abs(p.at.x - l.at.x) - halfW)
                const dy = Math.max(0, Math.abs(p.at.y - l.at.y) - HEIGHT / 2)
                expect(Math.hypot(dx, dy), `${l.text} sobre ${p.id}, ${where}`).toBeGreaterThanOrEqual(p.r)
              }
              for (const o of labels.filter((x) => x !== l)) {
                const apart =
                  Math.abs(o.at.x - l.at.x) >= (WIDTH[o.text] + WIDTH[l.text]) / 2 || Math.abs(o.at.y - l.at.y) >= HEIGHT
                expect(apart, `${l.text} con ${o.text}, ${where}`).toBe(true)
              }
              // El nombre sigue dentro de su zona: su centro no se sale de la elipse.
              const zone = snap.defense.find((d) => d.id === l.id)!.zone!
              const inside = ((l.at.x - zone.center.x) / zone.rx) ** 2 + ((l.at.y - zone.center.y) / zone.ry) ** 2
              expect(inside, `${l.text} fuera de su zona, ${where}`).toBeLessThanOrEqual(1)
            }
          }
        }
      })
    }
  }
})
