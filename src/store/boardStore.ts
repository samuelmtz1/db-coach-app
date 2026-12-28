import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { clampOffense, type BoardPlayer } from '../engine/board'
import { ballX } from '../engine/geometry'
import { placeOffense } from '../engine/strength'
import type { Hash, Phase, Point } from '../engine/types'
import { FORMATIONS } from '../data/formations'
import { INITIAL_SITUATION, isHash, sanitizeSituation } from '../features/shared/situation'
import { KEYS, isRecord, savedState, type Cleaned } from '../storage'

export type Tool = 'move' | 'route' | 'pen' | 'erase'
export type PenColor = 'white' | 'yellow' | 'red'

/** Ruta de un jugador. Los puntos son offsets desde el jugador: si lo mueven, la ruta lo sigue. */
export interface BoardRoute {
  points: Point[]
  dashed: boolean
  /** id de la ruta del menú (data/routes.ts) o null si se dibujó punto por punto. */
  templateId: string | null
}

export interface Stroke {
  id: string
  points: Point[]
  dashed: boolean
  color: PenColor
}

export interface BoardPlayerState extends BoardPlayer {
  /** Posición antes del snap (círculo punteado). Si existe, una línea punteada marca el motion. */
  presnap?: Point
}

/** Lo que se guarda y se deshace. `schemaVersion` sube si cambia el formato (ver CHANGELOG). */
export interface BoardDoc {
  schemaVersion: 1
  formationId: string
  hash: Hash
  players: BoardPlayerState[]
  routes: Record<string, BoardRoute>
  strokes: Stroke[]
}

export interface BoardUi {
  tool: Tool
  dashed: boolean
  color: PenColor
  showDefense: boolean
  frontId: string
  coverageId: string
  phase: Phase
}

const HISTORY_LIMIT = 100

/** id único para un trazo a mano. */
export const newStrokeId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function templatePlayers(formationId: string, hash: Hash): BoardPlayerState[] {
  const formation = FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0]
  return placeOffense(formation, hash).map((p) => ({
    id: p.id,
    label: p.label,
    pos: p.pos,
    eligible: p.eligible,
    lineman: p.lineman,
  }))
}

export function emptyDoc(formationId = INITIAL_SITUATION.formationId, hash: Hash = INITIAL_SITUATION.hash): BoardDoc {
  return { schemaVersion: 1, formationId, hash, players: templatePlayers(formationId, hash), routes: {}, strokes: [] }
}

interface BoardState {
  doc: BoardDoc
  past: BoardDoc[]
  future: BoardDoc[]
  ui: BoardUi
  selectedId: string | null

  setUi: (patch: Partial<BoardUi>) => void
  select: (id: string | null) => void

  /** Cambio con historial (un paso de deshacer). */
  commit: (next: (doc: BoardDoc) => BoardDoc) => void
  /** Inicio de un gesto largo (arrastre, trazo): guarda un paso de deshacer. */
  beginGesture: () => void
  /** Cambio en vivo durante el gesto, sin historial. */
  live: (next: (doc: BoardDoc) => BoardDoc) => void
  undo: () => void
  redo: () => void

  loadFormation: (formationId: string) => void
  setHash: (hash: Hash) => void
  clearDrawings: () => void
  resetBoard: () => void
}

const DEFAULT_UI: BoardUi = {
  tool: 'move',
  dashed: false,
  color: 'yellow',
  showDefense: true,
  frontId: INITIAL_SITUATION.frontId,
  coverageId: INITIAL_SITUATION.coverageId,
  phase: 'pre',
}

type SavedBoard = Pick<BoardState, 'doc' | 'ui'>

const isPoint = (x: unknown): x is Point => isRecord(x) && Number.isFinite(x.x) && Number.isFinite(x.y)
const isLine = (x: unknown): x is Point[] => Array.isArray(x) && x.every(isPoint)
const isColor = (x: unknown): x is PenColor => x === 'white' || x === 'yellow' || x === 'red'
const isTool = (x: unknown): x is Tool => x === 'move' || x === 'route' || x === 'pen' || x === 'erase'

const isPlayer = (x: unknown): x is BoardPlayerState =>
  isRecord(x) &&
  typeof x.id === 'string' &&
  typeof x.label === 'string' &&
  isPoint(x.pos) &&
  typeof x.eligible === 'boolean' &&
  typeof x.lineman === 'boolean' &&
  (x.presnap === undefined || isPoint(x.presnap))

const isRoute = (x: unknown): x is BoardRoute =>
  isRecord(x) && isLine(x.points) && typeof x.dashed === 'boolean' && (x.templateId === null || typeof x.templateId === 'string')

const isStroke = (x: unknown): x is Stroke =>
  isRecord(x) && typeof x.id === 'string' && isLine(x.points) && typeof x.dashed === 'boolean' && isColor(x.color)

const isBoardDoc = (x: unknown): x is BoardDoc =>
  isRecord(x) &&
  x.schemaVersion === 1 &&
  typeof x.formationId === 'string' &&
  isHash(x.hash) &&
  Array.isArray(x.players) &&
  x.players.every(isPlayer) &&
  isRecord(x.routes) &&
  Object.values(x.routes).every(isRoute) &&
  Array.isArray(x.strokes) &&
  x.strokes.every(isStroke)

/** La pizarra se abre completa o no se abre. La configuración se rehace campo por campo. */
function cleanBoard(saved: unknown): Cleaned<SavedBoard> {
  if (!isRecord(saved) || !isBoardDoc(saved.doc)) return { state: null, intact: false }
  const ui = isRecord(saved.ui) ? saved.ui : {}
  const { frontId, coverageId } = sanitizeSituation(ui)
  return {
    intact: true,
    state: {
      doc: saved.doc,
      ui: {
        tool: isTool(ui.tool) ? ui.tool : DEFAULT_UI.tool,
        dashed: typeof ui.dashed === 'boolean' ? ui.dashed : DEFAULT_UI.dashed,
        color: isColor(ui.color) ? ui.color : DEFAULT_UI.color,
        showDefense: typeof ui.showDefense === 'boolean' ? ui.showDefense : DEFAULT_UI.showDefense,
        frontId,
        coverageId,
        phase: ui.phase === 'pre' || ui.phase === 'post' ? ui.phase : DEFAULT_UI.phase,
      },
    },
  }
}

export const useBoardStore = create<BoardState>()(
  persist(
    (set, get) => {
      const push = (doc: BoardDoc) => ({ past: [...get().past, get().doc].slice(-HISTORY_LIMIT), future: [], doc })
      return {
        doc: emptyDoc(),
        past: [],
        future: [],
        ui: DEFAULT_UI,
        selectedId: null,

        setUi: (patch) => set((s) => ({ ui: { ...s.ui, ...patch } })),
        select: (selectedId) => set({ selectedId }),

        commit: (next) => set(push(next(get().doc))),
        beginGesture: () => set((s) => ({ past: [...s.past, s.doc].slice(-HISTORY_LIMIT), future: [] })),
        live: (next) => set((s) => ({ doc: next(s.doc) })),
        undo: () =>
          set((s) => {
            const prev = s.past.at(-1)
            if (!prev) return {}
            return { past: s.past.slice(0, -1), future: [s.doc, ...s.future], doc: prev }
          }),
        redo: () =>
          set((s) => {
            const next = s.future[0]
            if (!next) return {}
            return { past: [...s.past, s.doc], future: s.future.slice(1), doc: next }
          }),

        // Una plantilla nueva reacomoda a la ofensiva y borra rutas y motion. Los dibujos a mano se quedan.
        loadFormation: (formationId) =>
          set((s) => ({
            ...push({ ...s.doc, formationId, players: templatePlayers(formationId, s.doc.hash), routes: {} }),
            selectedId: null,
          })),
        // Cambiar el hash recorre todo con el balón: se conservan los jugadores movidos, rutas y dibujos.
        setHash: (hash) =>
          set((s) => {
            const dx = ballX(hash) - ballX(s.doc.hash)
            const shift = (p: Point) => ({ x: p.x + dx, y: p.y })
            return push({
              ...s.doc,
              hash,
              players: s.doc.players.map((p) => ({
                ...p,
                pos: clampOffense(shift(p.pos)),
                presnap: p.presnap && clampOffense(shift(p.presnap)),
              })),
              strokes: s.doc.strokes.map((st) => ({ ...st, points: st.points.map(shift) })),
            })
          }),
        clearDrawings: () =>
          set((s) => push({ ...s.doc, routes: {}, strokes: [], players: s.doc.players.map((p) => ({ ...p, presnap: undefined })) })),
        resetBoard: () => set((s) => ({ ...push(emptyDoc(s.doc.formationId, s.doc.hash)), selectedId: null })),
      }
    },
    {
      // La pizarra actual se guarda sola en este dispositivo. La biblioteca de jugadas llega en v1.6.0.
      name: KEYS.whiteboard,
      version: 1,
      storage: savedState(cleanBoard, 'Whiteboard'),
      partialize: (s): SavedBoard => ({ doc: s.doc, ui: s.ui }),
    },
  ),
)
