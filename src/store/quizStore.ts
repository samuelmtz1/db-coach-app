import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { QuestionKind } from '../engine/quiz'
import { COVERAGES, currentCover } from '../data/coverages'
import { FORMATIONS } from '../data/formations'
import { FRONTS } from '../data/fronts'
import { FIRST_COVERS, QUESTION_KINDS } from '../data/quiz'
import { KEYS, isRecord, savedState, type Cleaned } from '../storage'

export const COUNTS = [5, 10, 15, 20] as const
/** Segundos por pregunta. 0 = sin reloj. */
export const CLOCKS = [0, 10, 20, 30] as const

export interface QuizSetup {
  fronts: string[]
  covers: string[]
  formations: string[]
  kinds: QuestionKind[]
  count: number
  clock: number
  teams: boolean
  /** Preguntar también la variante: "Cover 3 Buzz" y no solo "Cover 3". */
  variants: boolean
}

/** Lo que contestó el grupo. `shown` = se vio la respuesta sin contar; `skipped` = se saltó. */
export type Mark = { answer: string } | 'shown' | 'skipped'

export interface QuizRun {
  /** Con la misma semilla, configuración y versión salen las mismas preguntas: no hace falta guardarlas. */
  seed: number
  setup: QuizSetup
  version: string
  index: number
  marks: (Mark | null)[]
  /** Equipo que se llevó el punto de cada pregunta. */
  points: ('A' | 'B' | null)[]
  /** false = en pausa: se ve la configuración, con el botón para continuar. */
  open: boolean
}

interface QuizState {
  setup: QuizSetup
  run: QuizRun | null
  setSetup: (patch: Partial<QuizSetup>) => void
  start: (total: number, seed: number) => void
  mark: (mark: Mark) => void
  /** Quita la marca y el punto de la pregunta actual. */
  undo: () => void
  point: (team: 'A' | 'B') => void
  next: () => void
  pause: () => void
  resume: () => void
  finish: () => void
}

const DEFAULT_SETUP: QuizSetup = {
  fronts: ['4-3-4'],
  covers: FIRST_COVERS,
  formations: FORMATIONS.map((f) => f.id),
  kinds: QUESTION_KINDS.map((k) => k.id),
  count: 10,
  clock: 0,
  teams: false,
  variants: false,
}

const replaceAt = <T,>(list: T[], i: number, value: T) => list.map((x, j) => (j === i ? value : x))

/** Ids que esta versión conoce, en el orden de los datos. */
function known<T extends string>(saved: unknown, ids: readonly T[], fallback: T[]): T[] {
  return Array.isArray(saved) ? ids.filter((id) => saved.includes(id)) : fallback
}

function cleanSetup(x: unknown): QuizSetup {
  const s = isRecord(x) ? x : {}
  const fronts = known(s.fronts, FRONTS.map((f) => f.id), DEFAULT_SETUP.fronts)
  // Un "Cover 3" de antes vale por la variante que ya se veía en cada frente elegido.
  const covers = Array.isArray(s.covers) ? s.covers.flatMap((c) => fronts.map((f) => currentCover(c, f))) : s.covers
  return {
    fronts,
    covers: known(covers, COVERAGES.map((c) => c.id), DEFAULT_SETUP.covers),
    formations: known(s.formations, FORMATIONS.map((f) => f.id), DEFAULT_SETUP.formations),
    kinds: known(s.kinds, QUESTION_KINDS.map((k) => k.id), DEFAULT_SETUP.kinds),
    count: COUNTS.find((n) => n === s.count) ?? DEFAULT_SETUP.count,
    clock: CLOCKS.find((n) => n === s.clock) ?? DEFAULT_SETUP.clock,
    teams: s.teams === true,
    variants: s.variants === true,
  }
}

const isMark = (x: unknown): x is Mark | null =>
  x === null || x === 'shown' || x === 'skipped' || (isRecord(x) && typeof x.answer === 'string')

/** Un Quiz a medias solo sigue en la misma versión: con otro contenido, la semilla daría otras preguntas. */
function cleanRun(x: unknown): QuizRun | null {
  if (!isRecord(x) || x.version !== __APP_VERSION__) return null
  const { seed, index, marks, points } = x
  if (typeof seed !== 'number' || typeof index !== 'number' || !Array.isArray(marks) || !Array.isArray(points)) return null
  const fits = Number.isInteger(index) && index >= 0 && index <= marks.length && marks.length === points.length
  if (!fits || !marks.every(isMark) || !points.every((p) => p === null || p === 'A' || p === 'B')) return null
  return { seed, index, marks, points, setup: cleanSetup(x.setup), version: __APP_VERSION__, open: x.open === true }
}

type SavedQuiz = Pick<QuizState, 'setup' | 'run'>

const cleanQuiz = (saved: unknown): Cleaned<SavedQuiz> =>
  isRecord(saved)
    ? { intact: true, state: { setup: cleanSetup(saved.setup), run: cleanRun(saved.run) } }
    : { intact: false, state: null }

export const useQuizStore = create<QuizState>()(
  persist(
    (set) => {
      const inRun = (change: (r: QuizRun) => Partial<QuizRun>) => set((s) => (s.run ? { run: { ...s.run, ...change(s.run) } } : {}))
      return {
        setup: DEFAULT_SETUP,
        run: null,
        setSetup: (patch) => set((s) => ({ setup: { ...s.setup, ...patch } })),
        start: (total, seed) =>
          set((s) => ({
            run: {
              seed,
              setup: s.setup,
              version: __APP_VERSION__,
              index: 0,
              marks: Array<null>(total).fill(null),
              points: Array<null>(total).fill(null),
              open: true,
            },
          })),
        mark: (mark) => inRun((r) => ({ marks: replaceAt(r.marks, r.index, mark) })),
        undo: () => inRun((r) => ({ marks: replaceAt(r.marks, r.index, null), points: replaceAt(r.points, r.index, null) })),
        point: (team) => inRun((r) => ({ points: replaceAt(r.points, r.index, r.points[r.index] === team ? null : team) })),
        next: () => inRun((r) => ({ index: Math.min(r.index + 1, r.marks.length) })),
        pause: () => inRun(() => ({ open: false })),
        resume: () => inRun(() => ({ open: true })),
        finish: () => set({ run: null }),
      }
    },
    {
      name: KEYS.quiz,
      version: 1,
      storage: savedState(cleanQuiz),
      partialize: (s): SavedQuiz => ({ setup: s.setup, run: s.run }),
    },
  ),
)
