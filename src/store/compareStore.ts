import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Phase } from '../engine/types'
import { currentCover } from '../data/coverages'
import { DIMS, DIM_ORDER, currentOption, nextOption } from '../features/compare/compare'
import { INITIAL_SITUATION, pickSituation, sanitizeSituation, type Situation } from '../features/shared/situation'
import { KEYS, isRecord, savedState, type Cleaned } from '../storage'

/** Lo que cambia entre los dos campos. Todo lo demás es igual en los dos. */
export type CompareDim = 'coverage' | 'formation' | 'front' | 'hash' | 'adjust'

interface CompareState extends Situation {
  dim: CompareDim
  /** Valor de la dimensión que cambia en el campo A y en el B (id de cover, formación, frente o hash; 'base' o 'on' en Ajuste). */
  a: string
  b: string
  phase: Phase
  selectedId: string | null
  /** Atenuar lo que no cambia. */
  highlight: boolean
  setDim: (dim: CompareDim, a: string, b: string) => void
  setBase: (patch: Partial<Situation>) => void
  setA: (value: string) => void
  setB: (value: string) => void
  swap: () => void
  setPhase: (phase: Phase) => void
  togglePhase: () => void
  select: (id: string | null) => void
  setHighlight: (on: boolean) => void
}

type SavedCompare = Situation & Pick<CompareState, 'dim' | 'a' | 'b'>

function cleanCompare(saved: unknown): Cleaned<SavedCompare> {
  if (!isRecord(saved)) return { state: null, intact: false }
  const base = sanitizeSituation(saved)
  const dim = DIM_ORDER.find((d) => d === saved.dim) ?? 'coverage'
  const known = (value: unknown): value is string => DIMS[dim].options.some((o) => o.value === value && !o.disabled)
  // Si A o B ya no existe, arrancan distintos: la situación base contra la siguiente opción.
  const start = currentOption(dim, base)
  const [savedA, savedB] = [saved.a, saved.b].map((v) => (dim === 'coverage' ? currentCover(v, base.frontId) : v))
  const [a, b] = known(savedA) && known(savedB) ? [savedA, savedB] : [start, nextOption(dim, start)]
  return { state: { ...base, dim, a, b }, intact: true }
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set) => ({
      ...INITIAL_SITUATION,
      dim: 'coverage',
      a: 'cover-3-sky',
      b: 'cover-3-buzz',
      phase: 'post',
      selectedId: null,
      highlight: true,
      setDim: (dim, a, b) => set({ dim, a, b, selectedId: null }),
      setBase: (patch) => set(patch),
      setA: (a) => set({ a }),
      setB: (b) => set({ b }),
      swap: () => set((s) => ({ a: s.b, b: s.a })),
      setPhase: (phase) => set({ phase }),
      togglePhase: () => set((s) => ({ phase: s.phase === 'pre' ? 'post' : 'pre' })),
      select: (selectedId) => set({ selectedId }),
      setHighlight: (highlight) => set({ highlight }),
    }),
    {
      name: KEYS.compare,
      version: 1,
      storage: savedState(cleanCompare),
      partialize: (s): SavedCompare => ({
        ...pickSituation(s),
        dim: s.dim,
        a: s.a,
        b: s.b,
      }),
    },
  ),
)
