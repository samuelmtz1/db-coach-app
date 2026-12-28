import { beforeEach, describe, expect, it, vi } from 'vitest'
import v130 from './__fixtures__/v1.3.0.json'
import v131 from './__fixtures__/v1.3.1.json'

// Frontera: lo que hay en localStorage al abrir → qué abre la app y qué queda guardado.

const BOARD = 'db-coach:whiteboard'
const VERIFY = 'db-coach:verify'

interface FakeOptions {
  /** Como Safari con los datos bloqueados: hasta leer lanza SecurityError. */
  blocked?: boolean
  /** Espacio total en caracteres. Al pasarlo, setItem lanza QuotaExceededError. */
  quota?: number
}

/** localStorage falso con el comportamiento documentado: textos, null si no existe, y error al llenarse. */
function openWith(entries: Record<string, unknown>, { blocked = false, quota = Infinity }: FakeOptions = {}) {
  const data = new Map(Object.entries(entries).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  const guard = () => {
    if (blocked) throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => {
      guard()
      return data.get(k) ?? null
    },
    setItem: (k: string, v: string) => {
      guard()
      const others = [...data].filter(([key]) => key !== k).reduce((n, [key, val]) => n + key.length + val.length, 0)
      if (others + k.length + v.length > quota) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
      data.set(k, String(v))
    },
    removeItem: (k: string) => {
      guard()
      data.delete(k)
    },
  })
  return data
}

const board = async () => (await import('../store/boardStore')).useBoardStore
const verify = async () => (await import('../store/verifyStore')).useVerifyStore
const clone = <T,>(x: T): T => structuredClone(x)

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('abre lo que guardó la v1.3.0', () => {
  it('Whiteboard: jugadores, rutas, trazos y configuración', async () => {
    openWith(v130)
    const s = (await board()).getState()
    expect(s.doc).toEqual(v130[BOARD].state.doc)
    expect(s.ui).toEqual(v130[BOARD].state.ui)
  })

  it('Verificar: todas las marcas y notas', async () => {
    openWith(v130)
    const s = (await verify()).getState()
    expect(s.rows).toEqual(v130[VERIFY].state.rows)
    expect(s.notes).toEqual(v130[VERIFY].state.notes)
    expect([s.frontId, s.coverageId]).toEqual(['4-3-4', 'cover-2'])
  })
})

describe('abre lo que guardó la v1.3.1', () => {
  it('Whiteboard y Verificar', async () => {
    openWith(v131)
    const b = (await board()).getState()
    expect(b.doc).toEqual(v131[BOARD].state.doc)
    expect(b.ui).toEqual(v131[BOARD].state.ui)
    const v = (await verify()).getState()
    expect(v.rows).toEqual(v131[VERIFY].state.rows)
    expect(v.notes).toEqual(v131[VERIFY].state.notes)
  })

  it('Coberturas y Comparar', async () => {
    openWith(v131)
    expect((await import('../store/labStore')).useLabStore.getState()).toMatchObject(v131['db-coach:lab'].state)
    expect((await import('../store/compareStore')).useCompareStore.getState()).toMatchObject(v131['db-coach:compare'].state)
  })
})

describe('ids que esta versión no conoce', () => {
  it('Whiteboard abre con el frente y el cover iniciales, y conserva la jugada', async () => {
    const saved = clone(v130)
    saved[BOARD].state.ui.frontId = '2-4-5'
    saved[BOARD].state.ui.coverageId = 'cover-3-sky'
    openWith(saved)
    const s = (await board()).getState()
    expect([s.ui.frontId, s.ui.coverageId]).toEqual(['4-3-4', 'cover-3'])
    expect(s.doc).toEqual(v130[BOARD].state.doc)
  })

  it('Verificar abre en la combinación inicial y no pierde marcas de combinaciones que no conoce', async () => {
    const saved = clone(v130) as typeof v130 & Record<string, unknown>
    saved[VERIFY].state.coverageId = 'cover-1'
    const rows = saved[VERIFY].state.rows as Record<string, unknown>
    rows['4-3-4|cover-1'] = clone(rows['4-3-4|cover-0'])
    openWith(saved)
    const s = (await verify()).getState()
    expect([s.frontId, s.coverageId]).toEqual(['4-3-4', 'cover-3'])
    expect(Object.keys(s.rows)).toContain('4-3-4|cover-1')
  })
})

describe('guardado dañado', () => {
  const damaged: [string, unknown][] = [
    ['texto cortado', JSON.stringify(v130[BOARD]).slice(0, 400)],
    ['un formato de otra versión', { state: v130[BOARD].state, version: 7 }],
    ['un jugador sin posición', { version: 1, state: { ...v130[BOARD].state, doc: { ...v130[BOARD].state.doc, players: [{ id: 'X' }] } } }],
  ]
  for (const [name, value] of damaged) {
    it(`Whiteboard con ${name}: abre una pizarra nueva y el original queda aparte, también después de tocar algo`, async () => {
      const data = openWith({ [BOARD]: value })
      const original = data.get(BOARD)
      const store = await board()
      expect(store.getState().doc.formationId).toBe('shotgun-2x2')
      store.getState().loadFormation('bunch')
      expect(JSON.parse(data.get(BOARD)!).state.doc.formationId).toBe('bunch')
      expect(data.get(`${BOARD}:original`)).toBe(original)
      const { useStorageStatus } = await import('./index')
      expect(useStorageStatus.getState().recovered).toEqual(['Whiteboard'])
    })
  }

  it('Verificar con una marca dañada: conserva las demás y guarda el original aparte', async () => {
    const saved = clone(v130)
    ;(saved[VERIFY].state.rows['4-3-4|cover-2'] as Record<string, unknown>).MIKE = { status: 'ok' }
    const data = openWith(saved)
    const original = data.get(VERIFY)
    const s = (await verify()).getState()
    expect(Object.keys(s.rows['4-3-4|cover-2'])).toHaveLength(10)
    expect(s.rows['4-3-4|cover-0']).toEqual(v130[VERIFY].state.rows['4-3-4|cover-0'])
    expect(data.get(`${VERIFY}:original`)).toBe(original)
  })

  it('un segundo daño no borra la copia del primero', async () => {
    const data = openWith({ [BOARD]: '{segundo', [`${BOARD}:original`]: '{primero' })
    await board()
    expect(data.get(`${BOARD}:original`)).toBe('{primero')
    expect(data.get(`${BOARD}:original-2`)).toBe('{segundo')
  })

  it('si no hay espacio para la copia, no escribe encima del original', async () => {
    const original = JSON.stringify(v130[BOARD]).slice(0, 400)
    const data = openWith({ [BOARD]: original }, { quota: 500 })
    const store = await board()
    store.getState().setHash('L')
    expect(data.get(BOARD)).toBe(original)
    const { useStorageStatus } = await import('./index')
    expect(useStorageStatus.getState().problem).toBe('full')
  })
})

describe('sin poder guardar', () => {
  it('almacenamiento bloqueado: la app abre, deja trabajar y avisa', async () => {
    openWith({}, { blocked: true })
    const store = await board()
    store.getState().loadFormation('trips')
    expect(store.getState().doc.formationId).toBe('trips')
    const { useStorageStatus } = await import('./index')
    expect(useStorageStatus.getState().problem).toBe('blocked')
  })

  it('almacenamiento lleno: avisa, y el aviso se quita cuando vuelve a guardar', async () => {
    const limits: FakeOptions = { quota: 100 }
    openWith({}, limits)
    const store = await board()
    store.getState().loadFormation('trips')
    const { useStorageStatus } = await import('./index')
    expect(useStorageStatus.getState().problem).toBe('full')
    openWith({})
    store.getState().loadFormation('bunch')
    expect(useStorageStatus.getState().problem).toBeNull()
  })
})

const lab = async () => (await import('../store/labStore')).useLabStore
const compare = async () => (await import('../store/compareStore')).useCompareStore

/** Cerrar y volver a abrir la app con lo que quedó guardado. */
function reopen(data: Map<string, string>) {
  vi.resetModules()
  return openWith(Object.fromEntries(data))
}

describe('recordar lo último', () => {
  it('Coberturas abre con la misma situación, en pre-snap, sin elegir a nadie y sin defensores movidos', async () => {
    const data = openWith({})
    const s = (await lab()).getState()
    s.setFront('3-3-5')
    s.setCoverage('cover-6')
    s.setFormation('trips')
    s.setHash('L')
    s.setPhase('post')
    s.select('FS')
    s.moveDefender('FS', { x: 20, y: 15 })
    reopen(data)
    expect((await lab()).getState()).toMatchObject({
      frontId: '3-3-5',
      coverageId: 'cover-6',
      formationId: 'trips',
      hash: 'L',
      phase: 'pre',
      selectedId: null,
      overrides: {},
    })
  })

  it('Comparar abre con lo que se comparaba, A y B, y la situación', async () => {
    const data = openWith({})
    const s = (await compare()).getState()
    s.setBase({ coverageId: 'cover-2', hash: 'R' })
    s.setDim('formation', 'bunch', 'empty')
    s.select('FS')
    reopen(data)
    expect((await compare()).getState()).toMatchObject({
      dim: 'formation',
      a: 'bunch',
      b: 'empty',
      coverageId: 'cover-2',
      hash: 'R',
      selectedId: null,
    })
  })

  it('con ids desconocidos abren los valores iniciales', async () => {
    const other = { frontId: '2-4-5', coverageId: 'cover-1', formationId: 'ace', hash: 'X' }
    openWith({
      'db-coach:lab': { version: 1, state: other },
      'db-coach:compare': { version: 1, state: { ...other, dim: 'coverage', a: 'cover-1', b: 'cover-2' } },
    })
    const initial = { frontId: '4-3-4', coverageId: 'cover-3', formationId: 'shotgun-2x2', hash: 'M' }
    expect((await lab()).getState()).toMatchObject(initial)
    expect((await compare()).getState()).toMatchObject({ ...initial, dim: 'coverage', a: 'cover-3', b: 'cover-4' })
  })

  it('con un guardado dañado abren los valores iniciales, sin aviso: se rehace con un toque', async () => {
    openWith({ 'db-coach:lab': '{mal', 'db-coach:compare': 'null' })
    expect((await lab()).getState().frontId).toBe('4-3-4')
    expect((await compare()).getState()).toMatchObject({ dim: 'coverage', a: 'cover-3', b: 'cover-4' })
    const { useStorageStatus } = await import('./index')
    expect(useStorageStatus.getState().recovered).toEqual([])
  })
})

it('las marcas hechas en la v1.3.0 siguen valiendo, salvo las de los safeties que cambiaron en la v1.4.0', async () => {
  openWith(v130)
  const { rows } = (await verify()).getState()
  const { buildChecklist, rowState } = await import('../features/verify/checklist')
  const state = (key: string, id: string) =>
    rowState(buildChecklist().find((c) => c.key === key)!.rows.find((r) => r.id === id)!, rows[key][id])
  const changed = Object.entries(rows).flatMap(([key, checks]) =>
    Object.keys(checks).flatMap((id) => (state(key, id) === 'changed' ? [`${key} ${id}`] : [])),
  )
  expect(changed).toEqual(['4-3-4|cover-2 SS', '4-3-4|cover-2 FS'])
})
