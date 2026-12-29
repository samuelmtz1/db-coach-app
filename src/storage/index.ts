import { create } from 'zustand'
import type { PersistStorage, StorageValue } from 'zustand/middleware'

// Todo lo que la app guarda en este dispositivo pasa por aquí. Reglas:
// - Una llave publicada nunca cambia de formato: si hace falta otro, se estrena una llave nueva.
// - Lo que no se puede leer se copia aparte antes de escribir encima.
// - Nunca se usa localStorage.clear(): el dominio se comparte con otras páginas.

export const KEYS = {
  lab: 'db-coach:lab',
  compare: 'db-coach:compare',
  whiteboard: 'db-coach:whiteboard:v2',
  verify: 'db-coach:verify:v2',
  present: 'db-coach:present',
  quiz: 'db-coach:quiz',
} as const

/**
 * De dónde se copia una llave la primera vez que se abre. La anterior se queda como está,
 * para la versión que la escribió: desde la v1.5.0 los covers tienen ids que las viejas no conocen.
 */
const COPIED_FROM: Record<string, string> = {
  [KEYS.whiteboard]: 'db-coach:whiteboard',
  [KEYS.verify]: 'db-coach:verify',
}

/** Versión del sobre de Zustand. No se sube: las versiones ya publicadas descartarían lo guardado. */
const ENVELOPE_VERSION = 1

interface StorageStatus {
  /** blocked = el navegador no deja guardar; full = no hay espacio. */
  problem: 'blocked' | 'full' | null
  /** Secciones cuyo guardado venía dañado. El original quedó copiado aparte. */
  recovered: string[]
  dismissRecovered: () => void
}

export const useStorageStatus = create<StorageStatus>((set) => ({
  problem: null,
  recovered: [],
  dismissRecovered: () => set({ recovered: [] }),
}))

/** Lo que se pudo rescatar de un guardado. `intact` es false si algo se tuvo que descartar. */
export interface Cleaned<T> {
  state: T | null
  intact: boolean
}

export const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

function report(e: unknown) {
  // El nombre del error de espacio cambia entre navegadores, pero siempre dice "quota".
  const full = e instanceof Error && /quota/i.test(e.name)
  useStorageStatus.setState({ problem: full ? 'full' : 'blocked' })
}

/** Copia el original a `<llave>:original` (o -2, -3...) sin pisar copias anteriores. */
function setAside(key: string, raw: string): boolean {
  try {
    for (let n = 1; ; n++) {
      const copy = `${key}:original${n > 1 ? `-${n}` : ''}`
      const existing = localStorage.getItem(copy)
      if (existing === raw) return true
      if (existing !== null) continue
      localStorage.setItem(copy, raw)
      return true
    }
  } catch (e) {
    report(e)
    return false
  }
}

/** Lo último que esta ventana leyó o escribió de cada llave. */
const seen = new Map<string, string | null>()

interface Reloadable {
  persist: { getOptions: () => { name?: string }; rehydrate: () => unknown }
}
const followed = new Map<string, Reloadable>()

/** Carga lo que guardó otra ventana. Si lo borró, la página empieza de nuevo. */
function catchUp(key: string, raw: string | null) {
  if (raw === null) location.reload()
  else followed.get(key)?.persist.rehydrate()
}

/** Con la app abierta en dos ventanas, la que quedó atrás carga lo nuevo antes de guardar. */
export function followOtherWindows(stores: Reloadable[]) {
  for (const store of stores) followed.set(store.persist.getOptions().name!, store)
  globalThis.addEventListener?.('storage', (e) => {
    if (e.key === null) location.reload()
    else if (followed.has(e.key)) catchUp(e.key, e.newValue)
  })
}

/** Lo que había antes de una importación, mientras se escribe la nueva. */
const PENDING = 'db-coach:importing'

/** Si una importación quedó a medias, regresa lo anterior completo. */
function undoReplace() {
  const raw = localStorage.getItem(PENDING)
  if (raw === null) return
  const before = Object.entries(JSON.parse(raw) as Record<string, string | null>)
  // Primero se libera espacio: lo anterior siempre cabe donde ya estaba.
  for (const [key] of before) localStorage.removeItem(key)
  for (const [key, value] of before) if (value !== null) localStorage.setItem(key, value)
  localStorage.removeItem(PENDING)
}

try {
  undoReplace()
} catch (e) {
  report(e)
}

/** Reemplaza varias secciones de una pieza: o quedan todas nuevas, o todas como estaban (false). */
export function replaceStored(states: Record<string, unknown>): boolean {
  try {
    localStorage.setItem(PENDING, JSON.stringify(Object.fromEntries(Object.keys(states).map((k) => [k, localStorage.getItem(k)]))))
    for (const [key, state] of Object.entries(states)) {
      localStorage.setItem(key, JSON.stringify({ state, version: ENVELOPE_VERSION }))
    }
    localStorage.removeItem(PENDING)
    return true
  } catch {
    try {
      undoReplace()
    } catch (e) {
      report(e)
    }
    return false
  }
}

const OWN_KEY = new RegExp(`^(${[...Object.values(KEYS), ...Object.values(COPIED_FROM), PENDING].join('|')})(:original(-\\d+)?)?$`)

/** Borra lo que guardó DB Coach, con sus copias. Nada más: el dominio se comparte con otras páginas. */
export function eraseAll() {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!)
  for (const key of keys) if (OWN_KEY.test(key)) localStorage.removeItem(key)
}

/**
 * Guardado para `persist` de Zustand. `clean` recibe lo que había y regresa lo que se puede usar.
 * Si algo estaba dañado, el original se copia aparte; `label` es el nombre que verá el coach en el aviso
 * (sin él no se avisa: para selecciones que se rehacen con un toque).
 */
export function savedState<T>(clean: (state: unknown) => Cleaned<T>, label?: string): PersistStorage<T> {
  /** Sin copia del original no se escribe encima de él. */
  let locked = false

  const write = (key: string, value: StorageValue<T>) => {
    try {
      const current = localStorage.getItem(key)
      if (followed.has(key) && current !== seen.get(key)) return catchUp(key, current)
      const raw = JSON.stringify(value)
      localStorage.setItem(key, raw)
      seen.set(key, raw)
      if (useStorageStatus.getState().problem) useStorageStatus.setState({ problem: null })
    } catch (e) {
      report(e)
    }
  }

  return {
    getItem: (key) => {
      let raw: string | null
      let copying = false
      try {
        raw = localStorage.getItem(key)
        if (raw === null && COPIED_FROM[key]) {
          raw = localStorage.getItem(COPIED_FROM[key])
          copying = raw !== null
        }
      } catch (e) {
        report(e)
        return null
      }
      seen.set(key, copying ? null : raw)
      if (raw === null) return null

      let cleaned: Cleaned<T> = { state: null, intact: false }
      try {
        const envelope: unknown = JSON.parse(raw)
        if (isRecord(envelope) && envelope.version === ENVELOPE_VERSION) cleaned = clean(envelope.state)
      } catch {
        // JSON ilegible: se trata como dañado.
      }
      if (!cleaned.intact) {
        // Si viene de la llave anterior, el original ya está a salvo ahí.
        if (!copying) locked = !setAside(key, raw)
        if (label) useStorageStatus.setState((s) => ({ recovered: [...s.recovered, label] }))
      }
      if (!cleaned.state) return null
      const value = { state: cleaned.state, version: ENVELOPE_VERSION }
      if (copying) write(key, value)
      return value
    },

    setItem: (key, value) => {
      if (!locked) write(key, value)
    },

    removeItem: (key) => {
      try {
        localStorage.removeItem(key)
      } catch (e) {
        report(e)
      }
    },
  }
}
