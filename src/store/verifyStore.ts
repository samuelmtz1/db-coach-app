import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Hash } from '../engine/types'
import { currentCover } from '../data/coverages'
import { INITIAL_SITUATION, isHash, sanitizeSituation } from '../features/shared/situation'
import { KEYS, isRecord, savedState, type Cleaned } from '../storage'

export type Mark = 'ok' | 'fix'

/** Formación y hash que el coach estaba viendo cuando escribió la nota. */
export interface ViewRef {
  formationId: string
  hash: Hash
}

export interface RowCheck {
  status: Mark
  note: string
  /** Rol + alineación + profundidad al momento de marcar. Si el contenido cambia, la marca queda vieja. */
  snapshot: string
  view: ViewRef
}

export interface ComboNote {
  text: string
  view: ViewRef
}

/** "4-3-4|cover-2" */
export const comboKey = (frontId: string, coverageId: string) => `${frontId}|${coverageId}`

/** Las marcas de una combinación guardada con un cover de antes pasan a su id de hoy. */
function currentCombos<T>(byCombo: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(byCombo).map(([key, value]) => {
      const [frontId, coverageId] = key.split('|')
      return [comboKey(frontId, String(currentCover(coverageId, frontId))), value]
    }),
  )
}

/** Qué renglones se ven en Verificar. */
export interface VerifyFilters {
  /** Solo LB y DB, sin la línea. */
  lbDb: boolean
  /** Solo el frente base. */
  baseFront: boolean
}

interface VerifyState {
  frontId: string
  coverageId: string
  /** Llave del ajuste que se revisa, o null si se ve un cover. No se guarda. */
  adjustmentKey: string | null
  view: ViewRef
  /** No se guardan: al abrir la app siempre empiezan encendidos. */
  filters: VerifyFilters
  rows: Record<string, Record<string, RowCheck>>
  notes: Record<string, ComboNote>
  selectCombo: (frontId: string, coverageId: string) => void
  selectAdjustment: (key: string | null) => void
  setView: (view: Partial<ViewRef>) => void
  setFilters: (filters: Partial<VerifyFilters>) => void
  /** Marca una fila. Tocar otra vez la misma marca la quita. */
  mark: (key: string, defenderId: string, status: Mark, snapshot: string) => void
  setRowNote: (key: string, defenderId: string, note: string) => void
  setComboNote: (key: string, text: string) => void
  clearAll: () => void
}

const DEFAULT_VIEW: ViewRef = { formationId: INITIAL_SITUATION.formationId, hash: INITIAL_SITUATION.hash }

export type SavedVerify = Pick<VerifyState, 'frontId' | 'coverageId' | 'rows' | 'notes'>

const isView = (x: unknown): x is ViewRef => isRecord(x) && typeof x.formationId === 'string' && isHash(x.hash)

const isRowCheck = (x: unknown): x is RowCheck =>
  isRecord(x) && (x.status === 'ok' || x.status === 'fix') && typeof x.note === 'string' && typeof x.snapshot === 'string' && isView(x.view)

const isComboNote = (x: unknown): x is ComboNote => isRecord(x) && typeof x.text === 'string' && isView(x.view)

/**
 * Descarta solo las marcas y notas ilegibles. Las de combinaciones que esta versión no conoce se conservan:
 * no se ven, pero siguen ahí para la versión que las guardó.
 */
export function cleanVerify(saved: unknown): Cleaned<SavedVerify> {
  if (!isRecord(saved) || !isRecord(saved.rows) || !isRecord(saved.notes)) return { state: null, intact: false }
  let intact = true
  const keep = <T>(source: Record<string, unknown>, valid: (x: unknown) => x is T): Record<string, T> => {
    const good: Record<string, T> = {}
    for (const [id, value] of Object.entries(source)) {
      if (valid(value)) good[id] = value
      else intact = false
    }
    return good
  }
  const rows: SavedVerify['rows'] = {}
  for (const [combo, checks] of Object.entries(keep(saved.rows, isRecord))) rows[combo] = keep(checks, isRowCheck)
  const notes = keep(saved.notes, isComboNote)
  const { frontId, coverageId } = sanitizeSituation(saved)
  return { state: { frontId, coverageId, rows: currentCombos(rows), notes: currentCombos(notes) }, intact }
}

export const useVerifyStore = create<VerifyState>()(
  persist(
    (set) => ({
      frontId: INITIAL_SITUATION.frontId,
      coverageId: INITIAL_SITUATION.coverageId,
      adjustmentKey: null,
      view: DEFAULT_VIEW,
      filters: { lbDb: true, baseFront: true },
      rows: {},
      notes: {},
      selectCombo: (frontId, coverageId) => set({ frontId, coverageId, adjustmentKey: null }),
      selectAdjustment: (adjustmentKey) => set({ adjustmentKey }),
      setView: (view) => set((s) => ({ view: { ...s.view, ...view } })),
      setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),
      mark: (key, defenderId, status, snapshot) =>
        set((s) => {
          const combo = { ...s.rows[key] }
          const prev = combo[defenderId]
          if (prev && prev.status === status && prev.snapshot === snapshot) delete combo[defenderId]
          else combo[defenderId] = { status, note: prev?.note ?? '', snapshot, view: prev?.view ?? s.view }
          return { rows: { ...s.rows, [key]: combo } }
        }),
      setRowNote: (key, defenderId, note) =>
        set((s) => {
          const prev = s.rows[key]?.[defenderId]
          if (!prev) return {}
          return { rows: { ...s.rows, [key]: { ...s.rows[key], [defenderId]: { ...prev, note, view: s.view } } } }
        }),
      setComboNote: (key, text) => set((s) => ({ notes: { ...s.notes, [key]: { text, view: s.view } } })),
      clearAll: () => set({ rows: {}, notes: {} }),
    }),
    {
      name: KEYS.verify,
      version: 1,
      storage: savedState(cleanVerify, 'Verificar'),
      partialize: (s): SavedVerify => ({ frontId: s.frontId, coverageId: s.coverageId, rows: s.rows, notes: s.notes }),
    },
  ),
)
