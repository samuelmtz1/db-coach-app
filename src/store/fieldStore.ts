import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Focus } from '../engine/focus'
import type { Moves, Phase, Point } from '../engine/types'
import { INITIAL_SITUATION, pickSituation, sanitizeSituation, type Situation } from '../features/shared/situation'
import { KEYS, isRecord, savedState } from '../storage'

export interface FieldState extends Situation {
  phase: Phase
  /** Respuesta oculta: en pre-snap no se ve nada que delate el cover. */
  hidden: boolean
  focus: Focus
  selectedId: string | null
  /** Jugadores movidos a mano antes y después del snap. Se borran al cambiar la situación. */
  moves: Required<Moves>
  setSituation: (patch: Partial<Situation>) => void
  setPhase: (phase: Phase) => void
  togglePhase: () => void
  /** El botón de respuesta. En post-snap ya se ve: ocultarla regresa a pre-snap. */
  toggleAnswer: () => void
  setFocus: (focus: Focus) => void
  select: (id: string | null) => void
  /** Mueve a un jugador en el momento que se está viendo. */
  move: (id: string, to: Point) => void
  resetMoves: () => void
  /** Regresa a la situación inicial (salida del aviso de error). */
  resetSituation: () => void
}

const noMoves = () => ({ pre: {}, post: {} })

/**
 * Un campo con su situación. Coberturas y Presentar usan el mismo, cada uno con su llave.
 * `startsHidden`: Presentar oculta la respuesta en cada situación nueva; Coberturas la deja como la puso el coach.
 */
function createFieldStore(key: string, startsHidden: boolean) {
  const fresh = () => ({ phase: 'pre' as Phase, hidden: startsHidden, selectedId: null, moves: noMoves() })

  return create<FieldState>()(
    persist(
      (set) => ({
        ...INITIAL_SITUATION,
        ...fresh(),
        focus: 'all',
        setSituation: (patch) =>
          set((s) => ({
            ...patch,
            moves: noMoves(),
            selectedId: 'hash' in patch || 'adjusted' in patch ? s.selectedId : null,
            ...(startsHidden || s.hidden ? { phase: 'pre', hidden: true } : {}),
          })),
        setPhase: (phase) => set({ phase }),
        togglePhase: () => set((s) => ({ phase: s.phase === 'pre' ? 'post' : 'pre' })),
        toggleAnswer: () => set((s) => (s.phase === 'post' ? { hidden: true, phase: 'pre' } : { hidden: !s.hidden })),
        setFocus: (focus) => set((s) => ({ focus: s.focus === focus ? 'all' : focus })),
        select: (selectedId) => set({ selectedId }),
        move: (id, to) => set((s) => ({ moves: { ...s.moves, [s.phase]: { ...s.moves[s.phase], [id]: to } } })),
        resetMoves: () => set({ moves: noMoves() }),
        resetSituation: () => set({ ...INITIAL_SITUATION, flipped: undefined, adjusted: undefined, ...fresh(), focus: 'all' }),
      }),
      {
        // Solo la situación: siempre abre en pre-snap, sin elegir a nadie y sin jugadores movidos.
        name: key,
        version: 1,
        storage: savedState((saved) => ({ state: sanitizeSituation(saved), intact: isRecord(saved) })),
        partialize: (s) => pickSituation(s),
      },
    ),
  )
}

export const useLabStore = createFieldStore(KEYS.lab, false)
export const usePresentStore = createFieldStore(KEYS.present, true)
