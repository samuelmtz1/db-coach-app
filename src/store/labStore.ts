import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Hash, Overrides, Phase, Point } from '../engine/types'
import { INITIAL_SITUATION, sanitizeSituation, type Situation } from '../features/shared/situation'
import { KEYS, isRecord, savedState } from '../storage'

interface LabState extends Situation {
  phase: Phase
  selectedId: string | null
  /** Defensores arrastrados a mano (solo alineación pre-snap). Se borran al cambiar la situación. */
  overrides: Overrides
  setFront: (id: string) => void
  setCoverage: (id: string) => void
  setFormation: (id: string) => void
  setHash: (hash: Hash) => void
  setPhase: (phase: Phase) => void
  togglePhase: () => void
  select: (id: string | null) => void
  moveDefender: (id: string, to: Point) => void
  resetOverrides: () => void
  /** Regresa a la situación inicial (salida del aviso de error). */
  resetSituation: () => void
}

const CLEAN_VIEW = { phase: 'pre' as Phase, selectedId: null, overrides: {} }

export const useLabStore = create<LabState>()(
  persist(
    (set) => ({
      ...INITIAL_SITUATION,
      ...CLEAN_VIEW,
      setFront: (frontId) => set({ frontId, selectedId: null, overrides: {} }),
      setCoverage: (coverageId) => set({ coverageId, selectedId: null, overrides: {} }),
      setFormation: (formationId) => set({ formationId, selectedId: null, overrides: {} }),
      setHash: (hash) => set({ hash, overrides: {} }),
      setPhase: (phase) => set({ phase }),
      togglePhase: () => set((s) => ({ phase: s.phase === 'pre' ? 'post' : 'pre' })),
      select: (selectedId) => set({ selectedId }),
      moveDefender: (id, to) => set((s) => ({ overrides: { ...s.overrides, [id]: to } })),
      resetOverrides: () => set({ overrides: {} }),
      resetSituation: () => set({ ...INITIAL_SITUATION, ...CLEAN_VIEW }),
    }),
    {
      // Solo la situación: siempre abre en pre-snap, sin elegir a nadie y sin defensores movidos.
      name: KEYS.lab,
      version: 1,
      storage: savedState((saved) => ({ state: sanitizeSituation(saved), intact: isRecord(saved) })),
      partialize: (s): Situation => ({ frontId: s.frontId, coverageId: s.coverageId, formationId: s.formationId, hash: s.hash }),
    },
  ),
)
