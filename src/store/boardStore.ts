import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BoardPlayer } from '../engine/board'
import { ballX } from '../engine/geometry'
import { clampPlayer } from '../engine/moves'
import { placeOffense } from '../engine/strength'
import type { Hash, Moves, Overrides, Phase, Point } from '../engine/types'
import { currentCover } from '../data/coverages'
import { INITIAL_SITUATION, formationOf, isHash, sanitizeSituation } from '../features/shared/situation'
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
  // Desde la v1.4.0. Son opcionales: las versiones anteriores las ignoran y abren lo demás.
  flipped?: boolean
  /** Dónde está cada jugador ofensivo después del snap, si lo movieron. */
  offensePost?: Overrides
  /** Defensores movidos a mano. Solo valen para el frente y el cover con que se movieron. */
  defense?: { frontId: string; coverageId: string; pre: Overrides; post: Overrides }
}

export interface BoardUi {
  tool: Tool
  dashed: boolean
  color: PenColor
  showDefense: boolean
  frontId: string
  coverageId: string
  phase: Phase
  /** Con el ajuste contra Trips o Bunch, si la ofensiva lo pide. */
  adjusted?: boolean
}

const HISTORY_LIMIT = 100

/** id único para un trazo a mano. */
export const newStrokeId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function templatePlayers(formationId: string, hash: Hash, flipped?: boolean): BoardPlayerState[] {
  return placeOffense(formationOf({ formationId, flipped }), hash).map((p) => ({
    id: p.id,
    label: p.label,
    pos: p.pos,
    eligible: p.eligible,
    lineman: p.lineman,
  }))
}

export function emptyDoc(
  formationId = INITIAL_SITUATION.formationId,
  hash: Hash = INITIAL_SITUATION.hash,
  flipped?: boolean,
): BoardDoc {
  return {
    schemaVersion: 1,
    formationId,
    hash,
    players: templatePlayers(formationId, hash, flipped),
    routes: {},
    strokes: [],
    ...(flipped ? { flipped } : {}),
  }
}

/** Sin defensa a la vista no hay snap: se mueve la alineación. */
export const boardPhase = (ui: BoardUi): Phase => (ui.showDefense ? ui.phase : 'pre')

/** Jugadores movidos que aplican al frente y cover que se están viendo. */
export function boardMoves(doc: BoardDoc, ui: BoardUi): Required<Moves> {
  const d = doc.defense?.frontId === ui.frontId && doc.defense.coverageId === ui.coverageId ? doc.defense : undefined
  return { pre: d?.pre ?? {}, post: { ...d?.post, ...doc.offensePost } }
}

/** Mueve a un jugador, de cualquier equipo, en el momento que se está viendo. */
export function moveOnBoard(doc: BoardDoc, ui: BoardUi, id: string, to: Point): BoardDoc {
  const phase = boardPhase(ui)
  if (doc.players.some((p) => p.id === id)) {
    const at = clampPlayer('offense', phase, to)
    if (phase === 'post') return { ...doc, offensePost: { ...doc.offensePost, [id]: at } }
    return { ...doc, players: doc.players.map((p) => (p.id === id ? { ...p, pos: at } : p)) }
  }
  const { frontId, coverageId } = ui
  const same = doc.defense?.frontId === frontId && doc.defense.coverageId === coverageId
  const base = same ? doc.defense! : { frontId, coverageId, pre: {}, post: {} }
  return { ...doc, defense: { ...base, [phase]: { ...base[phase], [id]: clampPlayer('defense', phase, to) } } }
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

  loadFormation: (formationId: string, flipped?: boolean) => void
  /** Abre una situación preparada en otro tab, como un paso que se puede deshacer. */
  openDoc: (doc: BoardDoc, ui: Partial<BoardUi>) => void
  /** Regresa a los defensores, y a la ofensiva después del snap, a donde los pone la regla. */
  resetMoves: () => void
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

export type SavedBoard = Pick<BoardState, 'doc' | 'ui'>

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

const isOverrides = (x: unknown): x is Overrides => isRecord(x) && Object.values(x).every(isPoint)

const isDefenseMoves = (x: unknown): x is NonNullable<BoardDoc['defense']> =>
  isRecord(x) && typeof x.frontId === 'string' && typeof x.coverageId === 'string' && isOverrides(x.pre) && isOverrides(x.post)

export const isBoardDoc = (x: unknown): x is BoardDoc =>
  isRecord(x) &&
  x.schemaVersion === 1 &&
  typeof x.formationId === 'string' &&
  isHash(x.hash) &&
  Array.isArray(x.players) &&
  x.players.every(isPlayer) &&
  isRecord(x.routes) &&
  Object.values(x.routes).every(isRoute) &&
  Array.isArray(x.strokes) &&
  x.strokes.every(isStroke) &&
  (x.flipped === undefined || typeof x.flipped === 'boolean') &&
  (x.offensePost === undefined || isOverrides(x.offensePost)) &&
  (x.defense === undefined || isDefenseMoves(x.defense))

/** La pizarra se abre completa o no se abre. La configuración se rehace campo por campo. */
export function cleanBoard(saved: unknown): Cleaned<SavedBoard> {
  if (!isRecord(saved) || !isBoardDoc(saved.doc)) return { state: null, intact: false }
  const ui = isRecord(saved.ui) ? saved.ui : {}
  const { doc } = saved
  const moved = doc.defense
  const { frontId, coverageId } = sanitizeSituation(ui)
  return {
    intact: true,
    state: {
      doc: moved ? { ...doc, defense: { ...moved, coverageId: String(currentCover(moved.coverageId, moved.frontId)) } } : doc,
      ui: {
        tool: isTool(ui.tool) ? ui.tool : DEFAULT_UI.tool,
        dashed: typeof ui.dashed === 'boolean' ? ui.dashed : DEFAULT_UI.dashed,
        color: isColor(ui.color) ? ui.color : DEFAULT_UI.color,
        showDefense: typeof ui.showDefense === 'boolean' ? ui.showDefense : DEFAULT_UI.showDefense,
        frontId,
        coverageId,
        phase: ui.phase === 'pre' || ui.phase === 'post' ? ui.phase : DEFAULT_UI.phase,
        ...(ui.adjusted === true ? { adjusted: true } : {}),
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

        // Una plantilla nueva reacomoda a los dos equipos y borra rutas y motion. Los dibujos a mano se quedan.
        loadFormation: (formationId, flipped) =>
          set((s) => ({
            ...push({ ...emptyDoc(formationId, s.doc.hash, flipped), strokes: s.doc.strokes }),
            selectedId: null,
          })),
        openDoc: (doc, ui) => set((s) => ({ ...push(doc), ui: { ...s.ui, ...ui }, selectedId: null })),
        resetMoves: () => set((s) => push({ ...s.doc, defense: undefined, offensePost: undefined })),
        // Cambiar el hash recorre todo con el balón: se conservan los jugadores ofensivos movidos, rutas y dibujos.
        // La defensa se vuelve a alinear desde el hash nuevo.
        setHash: (hash) =>
          set((s) => {
            const dx = ballX(hash) - ballX(s.doc.hash)
            const shift = (p: Point) => ({ x: p.x + dx, y: p.y })
            return push({
              ...s.doc,
              hash,
              defense: undefined,
              offensePost:
                s.doc.offensePost &&
                Object.fromEntries(Object.entries(s.doc.offensePost).map(([id, p]) => [id, clampPlayer('offense', 'post', shift(p))])),
              players: s.doc.players.map((p) => ({
                ...p,
                pos: clampPlayer('offense', 'pre', shift(p.pos)),
                presnap: p.presnap && clampPlayer('offense', 'pre', shift(p.presnap)),
              })),
              strokes: s.doc.strokes.map((st) => ({ ...st, points: st.points.map(shift) })),
            })
          }),
        clearDrawings: () =>
          set((s) => push({ ...s.doc, routes: {}, strokes: [], players: s.doc.players.map((p) => ({ ...p, presnap: undefined })) })),
        resetBoard: () => set((s) => ({ ...push(emptyDoc(s.doc.formationId, s.doc.hash, s.doc.flipped)), selectedId: null })),
      }
    },
    {
      // La pizarra actual se guarda sola en este dispositivo. La biblioteca de jugadas llega en v1.6.0.
      name: KEYS.whiteboard,
      version: 1,
      storage: savedState(cleanBoard, 'Whiteboard'),
      partialize: (s): SavedBoard => ({ doc: s.doc, ui: s.ui }),
      // Lo que se carga de nuevo (respaldo u otra ventana) no se puede deshacer hacia lo de antes.
      merge: (saved, current) => ({ ...current, ...(saved as SavedBoard | undefined), past: [], future: [], selectedId: null }),
    },
  ),
)
