import { beforeEach, describe, expect, it, vi } from 'vitest'
import v130 from './__fixtures__/v1.3.0.json'
import v131 from './__fixtures__/v1.3.1.json'
import v140 from './__fixtures__/v1.4.0.json'
import v141 from './__fixtures__/v1.4.1.json'
import v150 from './__fixtures__/v1.5.0.json'

// Frontera: lo que hay en localStorage al abrir → qué abre la app y qué queda guardado.

const BOARD = 'db-coach:whiteboard:v2'
const VERIFY = 'db-coach:verify:v2'
// Las llaves que escribieron las versiones hasta la 1.4.1.
const OLD_BOARD = 'db-coach:whiteboard'
const OLD_VERIFY = 'db-coach:verify'

/** Las marcas de Cover 3 en 4-3-4 pasan a Sky; lo demás queda igual. */
const renamed = (rows: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(rows).map(([k, v]) => [k === '4-3-4|cover-3' ? '4-3-4|cover-3-sky' : k, v]))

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
    get length() {
      return data.size
    },
    key: (i: number) => [...data.keys()][i] ?? null,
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
    expect(s.doc).toEqual(v130[OLD_BOARD].state.doc)
    expect(s.ui).toEqual(v130[OLD_BOARD].state.ui)
  })

  it('Verificar: todas las marcas y notas', async () => {
    openWith(v130)
    const s = (await verify()).getState()
    expect(s.rows).toEqual(v130[OLD_VERIFY].state.rows)
    expect(s.notes).toEqual(v130[OLD_VERIFY].state.notes)
    expect([s.frontId, s.coverageId]).toEqual(['4-3-4', 'cover-2'])
  })
})

describe('abre lo que guardó la v1.3.1', () => {
  it('Whiteboard y Verificar', async () => {
    openWith(v131)
    const b = (await board()).getState()
    expect(b.doc).toEqual(v131[OLD_BOARD].state.doc)
    expect(b.ui).toEqual({ ...v131[OLD_BOARD].state.ui, coverageId: 'cover-3-sky' })
    const v = (await verify()).getState()
    expect(v.rows).toEqual(renamed(v131[OLD_VERIFY].state.rows))
    expect(v.notes).toEqual(renamed(v131[OLD_VERIFY].state.notes))
  })

  it('Coberturas y Comparar', async () => {
    openWith(v131)
    expect((await import('../store/fieldStore')).useLabStore.getState()).toMatchObject(v131['db-coach:lab'].state)
    expect((await import('../store/compareStore')).useCompareStore.getState()).toMatchObject({ ...v131['db-coach:compare'].state, coverageId: 'cover-3-sky' })
  })
})

describe('abre lo que guardó la v1.4.0', () => {
  it('Pizarra volteada, con los dos equipos movidos después del snap', async () => {
    openWith(v140)
    const s = (await board()).getState()
    const saved = v140[OLD_BOARD].state.doc
    expect(s.doc).toEqual({ ...saved, defense: { ...saved.defense, coverageId: 'cover-3-sky' } })
    expect(s.doc.flipped).toBe(true)
    expect(Object.keys(s.doc.defense!.post)).toEqual(['FS'])
    expect(Object.keys(s.doc.offensePost!)).toEqual(['X'])
  })

  it('Coberturas, Presentar, Verificar y la configuración del Quiz', async () => {
    openWith(v140)
    const { useLabStore, usePresentStore } = await import('../store/fieldStore')
    expect(useLabStore.getState()).toMatchObject(v140['db-coach:lab'].state)
    expect(usePresentStore.getState()).toMatchObject(v140['db-coach:present'].state)
    expect((await verify()).getState().rows).toEqual(renamed(v140[OLD_VERIFY].state.rows))
    expect((await import('../store/quizStore')).useQuizStore.getState().setup).toMatchObject({
      ...v140['db-coach:quiz'].state.setup,
      covers: ['cover-0', 'cover-2', 'cover-3-sky', 'cover-4', 'cover-6'],
      // Las mismas seis, en el orden de hoy.
      formations: ['shotgun-2x2', 'shotgun-3x1', 'trips', 'bunch', 'empty', 'pro-i'],
    })
  })
})

it('abre lo que guardó la v1.4.1: cada Cover 3 pasa a la variante que ya se veía', async () => {
  openWith(v141)
  const { useLabStore } = await import('../store/fieldStore')
  expect(useLabStore.getState()).toMatchObject({ frontId: '4-2-5', coverageId: 'cover-3-buzz', formationId: 'trips' })
  expect((await board()).getState()).toMatchObject({ doc: v141[OLD_BOARD].state.doc, ui: { coverageId: 'cover-3-sky' } })
  expect((await verify()).getState().rows).toEqual(renamed(v141[OLD_VERIFY].state.rows))
})

it('abre lo que guardó la v1.5.0, ajustes incluidos', async () => {
  openWith(v150)
  const { useLabStore } = await import('../store/fieldStore')
  expect(useLabStore.getState()).toMatchObject({ frontId: '4-2-5', coverageId: 'cover-1', formationId: 'trips', adjusted: true })
  const { doc, ui } = (await board()).getState()
  expect({ doc, ui }).toMatchObject({ doc: v150['db-coach:whiteboard:v2'].state.doc, ui: { coverageId: 'cover-6', adjusted: true } })
  expect((await verify()).getState().rows).toEqual(v150['db-coach:verify:v2'].state.rows)
  expect((await import('../store/compareStore')).useCompareStore.getState().dim).toBe('adjust')
})

describe('ids que esta versión no conoce', () => {
  it('Whiteboard abre con el frente y el cover iniciales, y conserva la jugada', async () => {
    const saved = clone(v130)
    saved[OLD_BOARD].state.ui.frontId = '2-4-5'
    saved[OLD_BOARD].state.ui.coverageId = 'tampa-2'
    openWith(saved)
    const s = (await board()).getState()
    expect([s.ui.frontId, s.ui.coverageId]).toEqual(['4-3-4', 'cover-3-sky'])
    expect(s.doc).toEqual(v130[OLD_BOARD].state.doc)
  })

  it('Verificar abre en la combinación inicial y no pierde marcas de combinaciones que no conoce', async () => {
    const saved = clone(v130) as typeof v130 & Record<string, unknown>
    saved[OLD_VERIFY].state.coverageId = 'tampa-2'
    const rows = saved[OLD_VERIFY].state.rows as Record<string, unknown>
    rows['4-3-4|tampa-2'] = clone(rows['4-3-4|cover-0'])
    openWith(saved)
    const s = (await verify()).getState()
    expect([s.frontId, s.coverageId]).toEqual(['4-3-4', 'cover-3-sky'])
    expect(Object.keys(s.rows)).toContain('4-3-4|tampa-2')
  })
})

describe('guardado dañado', () => {
  const damaged: [string, unknown][] = [
    ['texto cortado', JSON.stringify(v130[OLD_BOARD]).slice(0, 400)],
    ['un formato de otra versión', { state: v130[OLD_BOARD].state, version: 7 }],
    ['un jugador sin posición', { version: 1, state: { ...v130[OLD_BOARD].state, doc: { ...v130[OLD_BOARD].state.doc, players: [{ id: 'X' }] } } }],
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
    ;(saved[OLD_VERIFY].state.rows['4-3-4|cover-2'] as Record<string, unknown>).MIKE = { status: 'ok' }
    const data = openWith({ [VERIFY]: saved[OLD_VERIFY] })
    const original = data.get(VERIFY)
    const s = (await verify()).getState()
    expect(Object.keys(s.rows['4-3-4|cover-2'])).toHaveLength(10)
    expect(s.rows['4-3-4|cover-0']).toEqual(v130[OLD_VERIFY].state.rows['4-3-4|cover-0'])
    expect(data.get(`${VERIFY}:original`)).toBe(original)
  })

  it('un segundo daño no borra la copia del primero', async () => {
    const data = openWith({ [BOARD]: '{segundo', [`${BOARD}:original`]: '{primero' })
    await board()
    expect(data.get(`${BOARD}:original`)).toBe('{primero')
    expect(data.get(`${BOARD}:original-2`)).toBe('{segundo')
  })

  it('si no hay espacio para la copia, no escribe encima del original', async () => {
    const original = JSON.stringify(v130[OLD_BOARD]).slice(0, 400)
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

const lab = async () => (await import('../store/fieldStore')).useLabStore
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
    s.setSituation({ frontId: '3-3-5', coverageId: 'cover-6', formationId: 'trips', hash: 'L' })
    s.setPhase('post')
    s.select('FS')
    s.move('FS', { x: 20, y: 15 })
    reopen(data)
    expect((await lab()).getState()).toMatchObject({
      frontId: '3-3-5',
      coverageId: 'cover-6',
      formationId: 'trips',
      hash: 'L',
      phase: 'pre',
      selectedId: null,
      moves: { pre: {}, post: {} },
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
    const other = { frontId: '2-4-5', coverageId: 'tampa-2', formationId: 'wildcat', hash: 'X' }
    openWith({
      'db-coach:lab': { version: 1, state: other },
      'db-coach:compare': { version: 1, state: { ...other, dim: 'coverage', a: 'tampa-2', b: 'cover-2' } },
    })
    const initial = { frontId: '4-3-4', coverageId: 'cover-3-sky', formationId: 'shotgun-2x2', hash: 'M' }
    expect((await lab()).getState()).toMatchObject(initial)
    expect((await compare()).getState()).toMatchObject({ ...initial, dim: 'coverage', a: 'cover-3-sky', b: 'cover-3-buzz' })
  })

  it('con un guardado dañado abren los valores iniciales, sin aviso: se rehace con un toque', async () => {
    openWith({ 'db-coach:lab': '{mal', 'db-coach:compare': 'null' })
    expect((await lab()).getState().frontId).toBe('4-3-4')
    expect((await compare()).getState()).toMatchObject({ dim: 'coverage', a: 'cover-3-sky', b: 'cover-3-buzz' })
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

describe('jugadores movidos en Whiteboard', () => {
  it('se guardan los dos equipos en los dos momentos, y se deshacen', async () => {
    const data = openWith(v131)
    const { useBoardStore: store, moveOnBoard, boardMoves } = await import('../store/boardStore')
    const move = (id: string, to: { x: number; y: number }) => store.getState().commit((d) => moveOnBoard(d, store.getState().ui, id, to))
    store.getState().setUi({ showDefense: true, phase: 'pre' })
    move('LT', { x: 20, y: -3 })
    move('MIKE', { x: 30, y: 6 })
    store.getState().setUi({ phase: 'post' })
    move('MIKE', { x: 33, y: 12 })
    move('X', { x: 8, y: 14 })

    const saved = JSON.parse(data.get(BOARD)!)
    vi.resetModules()
    openWith({ [BOARD]: saved })
    const again = await import('../store/boardStore')
    const { doc, ui } = again.useBoardStore.getState()
    expect(doc.players.find((p) => p.id === 'LT')!.pos).toEqual({ x: 20, y: -3 })
    expect(again.boardMoves(doc, ui)).toEqual({ pre: { MIKE: { x: 30, y: 6 } }, post: { MIKE: { x: 33, y: 12 }, X: { x: 8, y: 14 } } })

    store.getState().undo()
    expect(boardMoves(store.getState().doc, store.getState().ui).post).toEqual({ MIKE: { x: 33, y: 12 } })
  })

  it('los defensores movidos solo valen para su frente y su cover', async () => {
    openWith({})
    const { useBoardStore: store, moveOnBoard, boardMoves } = await import('../store/boardStore')
    store.getState().commit((d) => moveOnBoard(d, store.getState().ui, 'FS', { x: 20, y: 9 }))
    store.getState().setUi({ coverageId: 'cover-2' })
    expect(boardMoves(store.getState().doc, store.getState().ui).pre).toEqual({})
  })

  it('un jugador movido a un lugar ilegible: la pizarra se trata como dañada y el original queda aparte', async () => {
    const saved = clone(v131) as typeof v131 & Record<string, { state: { doc: object } }>
    Object.assign(saved[OLD_BOARD].state.doc, { offensePost: { X: { x: 'a' } } })
    const data = openWith({ [BOARD]: saved[OLD_BOARD] })
    await board()
    expect(data.get(`${BOARD}:original`)).toBe(JSON.stringify(saved[OLD_BOARD]))
  })
})

describe('Coberturas y Presentar', () => {
  it('recuerdan el lado de la formación, no los jugadores movidos ni la respuesta oculta', async () => {
    const data = openWith({})
    const { useLabStore: lab } = await import('../store/fieldStore')
    lab.getState().setSituation({ formationId: 'trips', flipped: true })
    lab.getState().move('Z', { x: 9, y: -1 })
    lab.getState().toggleAnswer()
    expect(JSON.parse(data.get('db-coach:lab')!).state).toEqual({
      frontId: '4-3-4', coverageId: 'cover-3-sky', formationId: 'trips', hash: 'M', flipped: true,
    })
  })

  it('cada situación nueva en Presentar vuelve a pre-snap con la respuesta oculta', async () => {
    openWith({})
    const { usePresentStore: p } = await import('../store/fieldStore')
    p.getState().setPhase('post')
    p.getState().setSituation({ coverageId: 'cover-4' })
    expect(p.getState()).toMatchObject({ phase: 'pre', hidden: true })
    p.getState().toggleAnswer()
    expect(p.getState().hidden).toBe(false)
  })
})

describe('Quiz a medias', () => {
  const quiz = async () => (await import('../store/quizStore')).useQuizStore

  it('al recargar sigue en la misma pregunta, con sus marcas y puntos', async () => {
    const data = openWith({})
    const s = (await quiz()).getState()
    s.setSetup({ covers: ['cover-2', 'cover-6'], teams: true })
    s.start(5, 42)
    s.mark({ answer: 'cover-2' })
    s.point('B')
    s.next()
    s.mark('skipped')
    const before = (await quiz()).getState().run
    reopen(data)
    expect((await quiz()).getState().run).toEqual(before)
    expect(before).toMatchObject({ index: 1, marks: [{ answer: 'cover-2' }, 'skipped', null, null, null], points: ['B', null, null, null, null] })
  })

  it('deshacer una marca quita también el punto', async () => {
    openWith({})
    const q = await quiz()
    q.getState().start(3, 1)
    q.getState().mark({ answer: 'cover-0' })
    q.getState().point('A')
    q.getState().undo()
    expect(q.getState().run).toMatchObject({ marks: [null, null, null], points: [null, null, null] })
  })

  it('uno empezado en otra versión no sigue, pero la configuración se conserva', async () => {
    const data = openWith({})
    const s = (await quiz()).getState()
    s.setSetup({ count: 20 })
    s.start(20, 42)
    const saved = JSON.parse(data.get('db-coach:quiz')!)
    saved.state.run.version = '1.3.9'
    saved.state.setup.covers.push('cover-9')
    vi.resetModules()
    openWith({ 'db-coach:quiz': saved })
    const again = (await quiz()).getState()
    expect(again.run).toBeNull()
    expect(again.setup.count).toBe(20)
    expect(again.setup.covers).not.toContain('cover-9')
  })
})

describe('respaldo', () => {
  const backup = () => import('../features/backup/backup')
  const read = async (text: string) => {
    const r = (await backup()).readBackup(text)
    if (!r.ok) throw new Error(r.message)
    return r.backup
  }
  const row = (note: string) => ({ status: 'ok' as const, note, snapshot: 'x', view: { formationId: 'trips', hash: 'L' as const } })

  it('exportar, borrar todo e importar deja la Pizarra y las marcas idénticas', async () => {
    openWith(v131)
    const before = { doc: (await board()).getState().doc, rows: (await verify()).getState().rows, notes: (await verify()).getState().notes }
    const text = (await backup()).exportBackup(new Date('2026-12-28T12:00:00Z'))

    vi.resetModules()
    openWith({})
    expect((await board()).getState().doc).not.toEqual(before.doc)
    expect((await backup()).applyBackup(await read(text), 'replace')).toBe(true)
    expect((await board()).getState().doc).toEqual(before.doc)
    expect((await verify()).getState()).toMatchObject({ rows: before.rows, notes: before.notes })
  })

  it('T1: importar, tocar algo y recargar conserva lo importado más el cambio', async () => {
    openWith(v131)
    const text = (await backup()).exportBackup(new Date())
    vi.resetModules()
    const data = openWith({})
    ;(await backup()).applyBackup(await read(text), 'replace')
    const doc = (await board()).getState().doc
    ;(await board()).getState().setUi({ dashed: true })
    reopen(data)
    expect((await board()).getState().doc).toEqual(doc)
    expect((await board()).getState().ui.dashed).toBe(true)
  })

  it('Agregar suma marcas, conserva las de este iPad si chocan y no toca la Pizarra', async () => {
    openWith({})
    ;(await verify()).setState({ rows: { '4-3-4|cover-2': { FS: row('del archivo'), SS: row('nueva') } } })
    const text = (await backup()).exportBackup(new Date())
    vi.resetModules()
    openWith(v131)
    const doc = (await board()).getState().doc
    ;(await verify()).setState({ rows: { '4-3-4|cover-2': { FS: row('de este iPad') } } })
    ;(await backup()).applyBackup(await read(text), 'add')
    expect((await verify()).getState().rows['4-3-4|cover-2']).toEqual({ FS: row('de este iPad'), SS: row('nueva') })
    expect((await board()).getState().doc).toEqual(doc)
  })

  it('T1: si no cabe, queda todo como estaba', async () => {
    openWith(v131)
    const text = (await backup()).exportBackup(new Date())
    vi.resetModules()
    const small = { ...clone(v131), 'otra-app': 'x' }
    const size = Object.entries(small).reduce((n, [k, v]) => n + k.length + (typeof v === 'string' ? v : JSON.stringify(v)).length, 0)
    const data = openWith(small, { quota: size + 50 })
    await board()
    await verify()
    const before = new Map(data)
    expect((await backup()).applyBackup(await read(text), 'replace')).toBe(false)
    expect(data).toEqual(before)
  })

  it('T1: si la app se cerró a media importación, al abrir regresa lo anterior completo', async () => {
    const original = JSON.stringify(v131[OLD_BOARD])
    const data = openWith({
      [BOARD]: '{"a medias',
      'db-coach:importing': { [BOARD]: original, [VERIFY]: null },
    })
    expect((await board()).getState().doc).toEqual(v131[OLD_BOARD].state.doc)
    expect(data.get(BOARD)).toBe(original)
    expect(data.has(VERIFY)).toBe(false)
    expect(data.has('db-coach:importing')).toBe(false)
  })

  describe('T6: un archivo malo se rechaza sin cambiar nada', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- se daña el archivo a propósito
    const change = (edit: (b: Record<string, any>) => void) => (good: string) => {
      const b = JSON.parse(good)
      edit(b)
      return JSON.stringify(b)
    }
    const bad: Record<string, (good: string) => string> = {
      cortado: (g) => g.slice(0, -40),
      HTML: () => '<!doctype html><img src=x onerror=alert(1)>',
      'de otra app': change((b) => (b.app = 'playbooks')),
      'sin pizarra': change((b) => delete b.stores.whiteboard),
      'con una llave de más': change((b) => (b.stores.otra = {})),
      'con una formación desconocida': change((b) => (b.stores.whiteboard.doc.formationId = 'wildcat')),
      'con una marca dañada': change((b) => (b.stores.verify.rows['4-3-4|cover-2'] = { FS: { status: 'ok' } })),
      'con un número infinito': (g) => g.replace(/"x":-?[\d.]+/, '"x":1e999'),
      'con __proto__': (g) => g.replace('"stores":{', '"stores":{"__proto__":{"a":1},'),
      'demasiado anidado': (g) => g.replace('"stores":{', `"stores":{"x":${'['.repeat(500)}${']'.repeat(500)},`),
    }
    for (const [name, spoil] of Object.entries(bad)) {
      it(name, async () => {
        const data = openWith(v131)
        const { exportBackup, readBackup } = await backup()
        const good = exportBackup(new Date())
        expect(readBackup(good).ok).toBe(true)
        const before = new Map(data)
        expect(spoil(good)).not.toBe(good)
        expect(readBackup(spoil(good)).ok).toBe(false)
        expect(data).toEqual(before)
      })
    }

    it('de una versión más nueva: lo explica', async () => {
      openWith({})
      const { exportBackup, readBackup } = await backup()
      const r = readBackup(change((b) => (b.schemaVersion = 3))(exportBackup(new Date())))
      expect(r).toMatchObject({ ok: false, message: expect.stringContaining('versión más nueva') })
    })
  })

  it('T3: borrar todo quita solo las llaves de DB Coach, con sus copias', async () => {
    const data = openWith({
      ...v131,
      'db-coach:verify:original': 'copia',
      'db-coach:verify:v2:original-2': 'copia',
      'db-coach-shipmas:verify': 'otra app',
      'db-coach:algo-nuevo': 'de otra versión',
      playbooks: 'otra app',
    })
    await board()
    ;(await import('.')).eraseAll()
    expect([...data.keys()].sort()).toEqual(['db-coach-shipmas:verify', 'db-coach:algo-nuevo', 'playbooks'])
  })
})

describe('FAIL-05: dos ventanas abiertas', () => {
  it('la que quedó atrás carga lo nuevo en lugar de guardar encima', async () => {
    const data = openWith({ [BOARD]: v131[OLD_BOARD] })
    const mine = await board()
    const { followOtherWindows } = await import('.')
    followOtherWindows([mine])
    const theirs = clone(v131[OLD_BOARD])
    theirs.state.doc.formationId = 'bunch'
    data.set(BOARD, JSON.stringify(theirs))

    mine.getState().clearDrawings()
    expect(JSON.parse(data.get(BOARD)!).state.doc).toEqual(theirs.state.doc)
    expect(mine.getState().doc.formationId).toBe('bunch')
    expect(mine.getState().past).toEqual([])

    mine.getState().setUi({ dashed: true })
    expect(JSON.parse(data.get(BOARD)!).state.ui.dashed).toBe(true)
  })
})

describe('lo guardado hasta la v1.4.1 pasa a llaves nuevas', () => {
  const mark = { status: 'ok' as const, note: '', snapshot: 'x', view: { formationId: 'trips', hash: 'L' as const } }
  const old = (rows: object) => ({ version: 1, state: { frontId: '4-2-5', coverageId: 'cover-3', rows, notes: { '3-3-5|cover-3': { text: 'ojo', view: mark.view } } } })
  const COMBOS = ['4-3-4', '3-4-4', '4-2-5', '3-3-5', '3-5-3', '5-3-3'].map((f) => `${f}|cover-3`)

  it('las marcas de Cover 3 pasan a Buzz en 4-2-5 y 3-3-5, y a Sky en los demás', async () => {
    openWith({ [OLD_VERIFY]: old(Object.fromEntries(COMBOS.map((c) => [c, { FS: { ...mark, note: c } }]))) })
    const s = (await verify()).getState()
    expect(Object.fromEntries(Object.entries(s.rows).map(([k, v]) => [k, v.FS.note]))).toEqual({
      '4-3-4|cover-3-sky': '4-3-4|cover-3',
      '3-4-4|cover-3-sky': '3-4-4|cover-3',
      '4-2-5|cover-3-buzz': '4-2-5|cover-3',
      '3-3-5|cover-3-buzz': '3-3-5|cover-3',
      '3-5-3|cover-3-sky': '3-5-3|cover-3',
      '5-3-3|cover-3-sky': '5-3-3|cover-3',
    })
    expect(Object.keys(s.notes)).toEqual(['3-3-5|cover-3-buzz'])
    expect([s.frontId, s.coverageId]).toEqual(['4-2-5', 'cover-3-buzz'])
  })

  it('las llaves anteriores quedan idénticas, y abrir otra vez no duplica ni pisa lo nuevo', async () => {
    const data = openWith(v140)
    const before = [data.get(OLD_BOARD), data.get(OLD_VERIFY)]
    ;(await board()).getState().loadFormation('bunch')
    ;(await verify()).getState().mark('4-3-4|cover-1', 'FS', 'ok', 'x')
    const rows = (await verify()).getState().rows
    const again = reopen(data)
    expect((await board()).getState().doc.formationId).toBe('bunch')
    expect((await verify()).getState().rows).toEqual(rows)
    expect([again.get(OLD_BOARD), again.get(OLD_VERIFY)]).toEqual(before)
    expect([...again.keys()].filter((k) => k.includes('original'))).toEqual([])
  })

  it('se copia al abrir, una sola vez: si después se usa la versión vieja, lo nuevo no cambia', async () => {
    const data = openWith(v131)
    await board()
    expect(data.has(BOARD)).toBe(true)
    data.set(OLD_BOARD, JSON.stringify(v130[OLD_BOARD]))
    reopen(data)
    expect((await board()).getState().doc).toEqual(v131[OLD_BOARD].state.doc)
  })

  it('si lo viejo estaba dañado, avisa y no lo toca', async () => {
    const data = openWith({ [OLD_BOARD]: '{cortado' })
    const store = await board()
    store.getState().loadFormation('bunch')
    expect(data.get(OLD_BOARD)).toBe('{cortado')
    expect(JSON.parse(data.get(BOARD)!).state.doc.formationId).toBe('bunch')
    const { useStorageStatus } = await import('./index')
    expect(useStorageStatus.getState().recovered).toEqual(['Whiteboard'])
  })

  it('Coberturas en 4-2-5 con Cover 3 abre en Buzz: la que ya se veía', async () => {
    openWith({ 'db-coach:lab': { version: 1, state: { frontId: '4-2-5', coverageId: 'cover-3', formationId: 'trips', hash: 'L' } } })
    expect((await lab()).getState()).toMatchObject({ frontId: '4-2-5', coverageId: 'cover-3-buzz', formationId: 'trips', hash: 'L' })
  })

  it('Comparar: un Cover 3 guardado en A o B pasa a su variante', async () => {
    openWith({ 'db-coach:compare': { version: 1, state: { frontId: '4-2-5', coverageId: 'cover-3', formationId: 'trips', hash: 'L', dim: 'coverage', a: 'cover-3', b: 'cover-4' } } })
    expect((await compare()).getState()).toMatchObject({ a: 'cover-3-buzz', b: 'cover-4' })
  })

  it('Quiz: Cover 3 pasa a la variante de los frentes elegidos, y lo nuevo empieza apagado', async () => {
    const setup = { fronts: ['4-3-4', '4-2-5'], covers: ['cover-3', 'cover-6'], count: 10 }
    openWith({ 'db-coach:quiz': { version: 1, state: { setup, run: null } } })
    expect((await import('../store/quizStore')).useQuizStore.getState().setup.covers).toEqual(['cover-3-sky', 'cover-3-buzz', 'cover-6'])
    vi.resetModules()
    openWith({})
    expect((await import('../store/quizStore')).useQuizStore.getState().setup.covers).toEqual(['cover-0', 'cover-2', 'cover-3-sky', 'cover-4', 'cover-6'])
  })

  it('un respaldo de la v1.4 se importa con las marcas en su variante', async () => {
    openWith({})
    const { readBackup, applyBackup } = await import('../features/backup/backup')
    const file = {
      app: 'db-coach', kind: 'respaldo', schemaVersion: 1, appVersion: '1.4.1', exportedAt: '2026-12-28T12:00:00.000Z',
      stores: { whiteboard: v140[OLD_BOARD].state, verify: old({ '4-2-5|cover-3': { FS: mark } }).state },
    }
    const r = readBackup(JSON.stringify(file))
    if (!r.ok) throw new Error(r.message)
    expect(applyBackup(r.backup, 'replace')).toBe(true)
    expect(Object.keys((await verify()).getState().rows)).toEqual(['4-2-5|cover-3-buzz'])
    expect((await board()).getState().doc.defense!.coverageId).toBe('cover-3-sky')
  })

  it('el respaldo nuevo dice que es de otro formato: una app vieja lo rechaza', async () => {
    openWith({})
    expect(JSON.parse((await import('../features/backup/backup')).exportBackup(new Date())).schemaVersion).toBe(2)
  })
})
