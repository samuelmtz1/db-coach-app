import { create } from 'zustand'
import type { PersistStorage } from 'zustand/middleware'

// Todo lo que la app guarda en este dispositivo pasa por aquí. Reglas:
// - Una llave publicada nunca cambia de formato: si hace falta otro, se estrena una llave nueva.
// - Lo que no se puede leer se copia aparte antes de escribir encima.
// - Nunca se usa localStorage.clear(): el dominio se comparte con otras páginas.

export const KEYS = {
  lab: 'db-coach:lab',
  compare: 'db-coach:compare',
  whiteboard: 'db-coach:whiteboard',
  verify: 'db-coach:verify',
  present: 'db-coach:present',
  quiz: 'db-coach:quiz',
} as const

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

/**
 * Guardado para `persist` de Zustand. `clean` recibe lo que había y regresa lo que se puede usar.
 * Si algo estaba dañado, el original se copia aparte; `label` es el nombre que verá el coach en el aviso
 * (sin él no se avisa: para selecciones que se rehacen con un toque).
 */
export function savedState<T>(clean: (state: unknown) => Cleaned<T>, label?: string): PersistStorage<T> {
  /** Sin copia del original no se escribe encima de él. */
  let locked = false

  return {
    getItem: (key) => {
      let raw: string | null
      try {
        raw = localStorage.getItem(key)
      } catch (e) {
        report(e)
        return null
      }
      if (raw === null) return null

      let cleaned: Cleaned<T> = { state: null, intact: false }
      try {
        const envelope: unknown = JSON.parse(raw)
        if (isRecord(envelope) && envelope.version === ENVELOPE_VERSION) cleaned = clean(envelope.state)
      } catch {
        // JSON ilegible: se trata como dañado.
      }
      if (!cleaned.intact) {
        locked = !setAside(key, raw)
        if (label) useStorageStatus.setState((s) => ({ recovered: [...s.recovered, label] }))
      }
      return cleaned.state && { state: cleaned.state, version: ENVELOPE_VERSION }
    },

    setItem: (key, value) => {
      if (locked) return
      try {
        localStorage.setItem(key, JSON.stringify(value))
        if (useStorageStatus.getState().problem) useStorageStatus.setState({ problem: null })
      } catch (e) {
        report(e)
      }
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
