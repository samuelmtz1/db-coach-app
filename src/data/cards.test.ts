import { describe, expect, it } from 'vitest'
import { adjustmentFor } from './adjustments'
import { ASSIGNMENTS } from './assignments'
import { cardFor } from './cards'
import { COVERAGES } from './coverages'
import { FORMATIONS } from './formations'
import { FRONTS } from './fronts'
import { alignDefense } from '../engine/align'

const at = (frontId: string, coverageId: string, formationId = 'shotgun-2x2') =>
  alignDefense(
    FRONTS.find((f) => f.id === frontId)!,
    coverageId,
    ASSIGNMENTS[frontId][coverageId],
    FORMATIONS.find((f) => f.id === formationId)!,
    'M',
    {},
    (shape) => adjustmentFor(coverageId, shape).adjustment,
  )

describe('ficha del DB', () => {
  it('toda responsabilidad de todo frente, cover y formación tiene su ficha completa', () => {
    for (const front of FRONTS)
      for (const c of COVERAGES)
        for (const f of FORMATIONS) {
          const snap = at(front.id, c.id, f.id)
          for (const d of snap.defense) {
            const card = cardFor(d, snap)
            for (const part of [card.eyes, card.leverage, card.help, card.mistake]) {
              expect(part.length, `${d.roleLabel}, ${front.name} ${c.name} ${f.name}`).toBeGreaterThan(10)
            }
          }
        }
  })

  it('en man, la ayuda depende del cover: en Cover 1 está el FS y en Cover 0 no hay nadie', () => {
    const corner = (coverageId: string) => {
      const snap = at('4-3-4', coverageId)
      return cardFor(snap.defense.find((d) => d.id === 'CB_S')!, snap)
    }
    expect(corner('cover-1').help).toContain('centro profundo')
    expect(corner('cover-0').help).toContain('Nadie')
    expect(corner('cover-1').leverage).toContain('fuera')
    expect(corner('cover-0').leverage).toContain('dentro')
  })

  it('en man, el que toma a un back mira al back y no a un receptor', () => {
    const snap = at('4-3-4', 'cover-0')
    const onBack = snap.defense.find((d) => d.manTargetId === 'RB')!
    expect(cardFor(onBack, snap).eyes).toContain('back')
  })

  it('el cuarto de afuera y el de adentro no leen lo mismo', () => {
    const snap = at('4-3-4', 'cover-4')
    const eyes = (id: string) => cardFor(snap.defense.find((d) => d.id === id)!, snap).eyes
    expect(eyes('CB_S')).not.toBe(eyes('SS'))
  })
})
