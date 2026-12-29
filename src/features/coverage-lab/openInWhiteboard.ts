import type { Situation } from '../shared/situation'
import type { Moves, Phase } from '../../engine/types'
import { emptyDoc, useBoardStore, type BoardDoc } from '../../store/boardStore'

interface Scene extends Situation {
  moves: Required<Moves>
  phase: Phase
  /** Con la respuesta oculta, la Pizarra abre sin defensa: si no, delataría el cover. */
  concealed: boolean
}

/** La situación de Coberturas como una Pizarra nueva, con los jugadores donde los dejó el coach. */
export function boardFrom({ frontId, coverageId, formationId, hash, flipped, moves }: Scene): BoardDoc {
  const doc = emptyDoc(formationId, hash, flipped)
  const offense = new Set(doc.players.map((p) => p.id))
  const pick = (from: Moves['pre'] = {}, team: 'offense' | 'defense') =>
    Object.fromEntries(Object.entries(from).filter(([id]) => offense.has(id) === (team === 'offense')))
  return {
    ...doc,
    players: doc.players.map((p) => ({ ...p, pos: moves.pre[p.id] ?? p.pos })),
    offensePost: pick(moves.post, 'offense'),
    defense: { frontId, coverageId, pre: pick(moves.pre, 'defense'), post: pick(moves.post, 'defense') },
  }
}

/** ¿Hay algo en la Pizarra que se perdería de vista al abrir otra? */
export function boardHasWork(doc: BoardDoc): boolean {
  const template = emptyDoc(doc.formationId, doc.hash, doc.flipped).players
  const some = (o?: object) => Object.keys(o ?? {}).length > 0
  return (
    doc.strokes.length > 0 ||
    some(doc.routes) ||
    some(doc.offensePost) ||
    some(doc.defense?.pre) ||
    some(doc.defense?.post) ||
    doc.players.some((p, i) => p.presnap || p.pos.x !== template[i]?.pos.x || p.pos.y !== template[i]?.pos.y)
  )
}

export function openInWhiteboard(scene: Scene) {
  const { frontId, coverageId, phase, concealed, adjusted } = scene
  useBoardStore.getState().openDoc(boardFrom(scene), { frontId, coverageId, adjusted, phase, showDefense: !concealed, tool: 'move' })
  window.location.hash = 'whiteboard'
}
