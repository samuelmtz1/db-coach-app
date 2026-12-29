import { describe, expect, it } from 'vitest'
import { DIM_ORDER, adjustmentOf, currentOption, nextOption, paneOptions, sideSituation } from './compare'
import type { Situation } from '../shared/situation'

const base = (patch: Partial<Situation> = {}): Situation => ({
  frontId: '4-3-4',
  coverageId: 'cover-2',
  formationId: 'trips',
  hash: 'M',
  ...patch,
})

describe('Comparar', () => {
  it('compara cinco cosas, una a la vez', () => {
    expect(DIM_ORDER).toEqual(['coverage', 'formation', 'front', 'hash', 'adjust'])
    expect(paneOptions('coverage').map((o) => o.label)).toEqual(['C0', 'C1', 'C2', 'C3 Sky', 'C3 Buzz', 'C3 Cloud', 'C4', 'C6'])
  })

  it('Ajuste empieza en Base contra Con ajuste, con lo demás igual', () => {
    const a = currentOption('adjust', base())
    const b = nextOption('adjust', a)
    expect(sideSituation(base(), 'adjust', a)).toEqual({ ...base(), adjusted: undefined })
    expect(sideSituation(base(), 'adjust', b)).toEqual({ ...base(), adjusted: true })
  })

  it('las otras cuatro comparan en Base, aunque Coberturas esté con ajuste', () => {
    expect(sideSituation(base({ adjusted: true }), 'coverage', 'cover-4')).toEqual({ ...base({ coverageId: 'cover-4' }), adjusted: undefined })
  })

  it('dice cuál ajuste es, o por qué no hay', () => {
    expect(adjustmentOf(base()).adjustment?.id).toBe('cover-2-trips')
    expect(adjustmentOf(base({ formationId: 'shotgun-2x2' })).reason).toContain('3 receptores')
  })
})
