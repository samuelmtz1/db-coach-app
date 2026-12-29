import { describe, expect, it } from 'vitest'
import { buildAdjustmentChecklist, buildChecklist, buildSummary, comboProgress, filterChecklist, rowState, type Combo } from './checklist'
import type { RowCheck } from '../../store/verifyStore'

const combos = buildChecklist()
const c434 = combos.find((c) => c.key === '4-3-4|cover-3-sky')!
const ss = c434.rows.find((r) => r.id === 'SS')!
const view = { formationId: 'shotgun-2x2', hash: 'M' as const }
const check = (status: 'ok' | 'fix', snapshot: string, note = ''): RowCheck => ({ status, note, snapshot, view })

describe('modo Verificar', () => {
  it('48 combinaciones con 11 filas cada una y sin errores', () => {
    expect(combos).toHaveLength(48)
    for (const c of combos) {
      expect(c.error, c.key).toBeUndefined()
      expect(c.rows, c.key).toHaveLength(11)
    }
  })

  it('cada fila trae rol, alineación y profundidad', () => {
    expect(ss.roleLabel).toBe('Curl/Flat Strong')
    expect(ss.alignLabel).toBe('Apex strong')
    expect(ss.depth).toBe(7)
    expect(ss.snapshot).toBe('Curl/Flat Strong | Apex strong | 7 yd')
  })

  it('una marca hecha antes de un cambio de contenido queda como "changed"', () => {
    expect(rowState(ss, undefined)).toBe('pending')
    expect(rowState(ss, check('ok', ss.snapshot))).toBe('ok')
    expect(rowState(ss, check('ok', 'Curl/Flat Strong | Apex strong | 8 yd'))).toBe('changed')
  })

  it('progreso por combinación', () => {
    const p = comboProgress(c434, { SS: check('fix', ss.snapshot), FS: check('ok', 'viejo') })
    expect(p).toEqual({ ok: 0, fix: 1, pending: 10, changed: 1, total: 11 })
  })

  it('el resumen lista las correcciones con su nota y la formación que estaba viendo', () => {
    const text = buildSummary(
      combos,
      { '4-3-4|cover-3-sky': { SS: { ...check('fix', ss.snapshot, 'Debe ir a 8 yd'), view: { formationId: 'trips', hash: 'L' } } } },
      { '4-3-4|cover-3-sky': { text: 'Revisar el Will', view } },
      '1.1.0',
    )
    expect(text).toContain('DB Coach v1.1.0 · Verificación (Shotgun 2x2, balón al centro)')
    expect(text).toContain('Revisadas: 0/48 combinaciones · 0 OK · 1 por corregir')
    expect(text).toContain('4-3-4 + Cover 3 Sky')
    expect(text).toContain('  ✘ SS (Strong Safety) · Curl/Flat Strong | Apex strong | 7 yd')
    expect(text).toContain('    Nota: Debe ir a 8 yd (viendo Trips, hash izq.)')
    expect(text).toContain('  Nota general: Revisar el Will')
    expect(text).toContain('Sin terminar (48)')
  })
})

describe('filtros de Verificar', () => {
  const all = buildChecklist()
  const rowsIn = (combos: Combo[]) => combos.reduce((n, c) => n + c.rows.length, 0)

  it('con los dos filtros quedan 56 renglones: LB y DB del 4-3-4 en 8 covers', () => {
    const visible = filterChecklist(all, { lbDb: true, baseFront: true })
    expect(rowsIn(all)).toBe(528)
    expect(rowsIn(visible)).toBe(56)
    expect(new Set(visible.flatMap((c) => c.rows.map((r) => r.group)))).toEqual(new Set(['LB', 'DB']))
    expect(visible.map((c) => c.key)).toEqual(
      ['cover-0', 'cover-1', 'cover-2', 'cover-3-sky', 'cover-3-buzz', 'cover-3-cloud', 'cover-4', 'cover-6'].map((c) => `4-3-4|${c}`),
    )
  })

  it('cada filtro funciona solo, y sin filtros se ve todo', () => {
    expect(rowsIn(filterChecklist(all, { lbDb: false, baseFront: true }))).toBe(88)
    expect(filterChecklist(all, { lbDb: true, baseFront: false })).toHaveLength(48)
    expect(filterChecklist(all, { lbDb: false, baseFront: false })).toEqual(all)
  })

  it('el progreso cuenta solo lo visible, y el resumen incluye las marcas ocultas', () => {
    const combo = all.find((c) => c.key === '4-3-4|cover-3-sky')!
    const line = combo.rows.find((r) => r.group === 'DL')!
    const view = { formationId: 'shotgun-2x2', hash: 'M' as const }
    const checks: Record<string, RowCheck> = Object.fromEntries(
      combo.rows.filter((r) => r.group !== 'DL').map((r) => [r.id, { status: 'ok', note: '', snapshot: r.snapshot, view }]),
    )
    checks[line.id] = { status: 'fix', note: 'Marca en la línea', snapshot: line.snapshot, view }
    const visible = filterChecklist(all, { lbDb: true, baseFront: true }).find((c) => c.key === combo.key)!
    expect(comboProgress(visible, checks)).toMatchObject({ ok: 7, fix: 0, pending: 0, total: 7 })
    expect(buildSummary(all, { [combo.key]: checks }, {}, '1.3.1')).toContain('Marca en la línea')
  })
})

describe('ajustes en Verificar', () => {
  const list = buildAdjustmentChecklist()

  it('cada ajuste es una lista corta con a quién mueve, dónde queda y qué hace', () => {
    expect(list).toHaveLength(9)
    const mike = list.find((c) => c.key === 'ajuste|cover-2-trips')!
    expect(mike.title).toBe('Cover 2 contra Trips')
    expect(mike.rows).toHaveLength(1)
    expect(mike.rows[0]).toMatchObject({ name: 'Mike', roleLabel: 'Hole', depth: 5 })
    expect(mike.rows[0].note).toContain('corre con el #3')
    // Si cambia la explicación, la marca anterior deja de valer.
    expect(mike.rows[0].snapshot).toContain(mike.rows[0].note!)
    for (const c of list) expect(c.rows.length, c.key).toBe(c.adjustment!.rules.length)
  })

  it('el resumen los cuenta aparte y lista sus correcciones', () => {
    const mike = list.find((c) => c.key === 'ajuste|cover-2-trips')!
    const text = buildSummary(
      [...combos, ...list],
      { [mike.key]: { MIKE: check('fix', mike.rows[0].snapshot, 'Lo hace el Will') } },
      {},
      '1.5.0',
    )
    expect(text).toContain('Revisadas: 0/48 combinaciones y 1/9 ajustes · 0 OK · 1 por corregir')
    expect(text).toContain('Ajuste: Cover 2 contra Trips')
    expect(text).toContain('Lo hace el Will')
  })
})
