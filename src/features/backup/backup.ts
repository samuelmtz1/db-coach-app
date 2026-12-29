import { COVERAGES } from '../../data/coverages'
import { FORMATIONS } from '../../data/formations'
import { FRONTS } from '../../data/fronts'
import { KEYS, isRecord, replaceStored } from '../../storage'
import { cleanBoard, useBoardStore, type SavedBoard } from '../../store/boardStore'
import { cleanVerify, useVerifyStore, type SavedVerify } from '../../store/verifyStore'

/** Sube en cada versión que cambie el formato o agregue ids: así una app vieja sabe que no lo puede leer. */
const SCHEMA_VERSION = 2

export const MAX_BYTES = 5 * 1024 * 1024
const MAX_DEPTH = 12

export interface Backup {
  exportedAt: Date
  appVersion: string
  whiteboard: SavedBoard
  verify: SavedVerify
}

export type ReadResult = { ok: true; backup: Backup } | { ok: false; message: string }

const current = () => {
  const { doc, ui } = useBoardStore.getState()
  const { frontId, coverageId, rows, notes } = useVerifyStore.getState()
  return { whiteboard: { doc, ui }, verify: { frontId, coverageId, rows, notes } }
}

export function exportBackup(now: Date): string {
  return JSON.stringify({
    app: 'db-coach',
    kind: 'respaldo',
    schemaVersion: SCHEMA_VERSION,
    appVersion: __APP_VERSION__,
    exportedAt: now.toISOString(),
    stores: current(),
  })
}

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype']

/** Nada de llaves que alteren objetos, números infinitos ni anidado sin fin. */
function isPlainData(x: unknown, depth = 0): boolean {
  if (typeof x === 'number') return Number.isFinite(x)
  if (typeof x !== 'object' || x === null) return true
  return depth < MAX_DEPTH && Object.entries(x).every(([k, v]) => !FORBIDDEN_KEYS.includes(k) && isPlainData(v, depth + 1))
}

const has = (list: { id: string }[], id: string) => list.some((x) => x.id === id)

/**
 * Revisa un archivo de respaldo. A diferencia de lo guardado en el iPad, aquí no se rescata nada:
 * si algo no cuadra, se rechaza completo.
 */
export function readBackup(text: string): ReadResult {
  const reject = (message: string): ReadResult => ({ ok: false, message })
  const damaged = reject('El archivo está dañado o incompleto. No se cambió nada.')

  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return damaged
  }
  if (!isRecord(file) || file.app !== 'db-coach' || file.kind !== 'respaldo') {
    return reject('Este archivo no es un respaldo de DB Coach. No se cambió nada.')
  }
  if (typeof file.schemaVersion === 'number' && file.schemaVersion > SCHEMA_VERSION) {
    return reject('Este respaldo es de una versión más nueva de DB Coach. Actualiza la app y vuelve a intentar. No se cambió nada.')
  }
  const { stores, exportedAt, appVersion } = file
  // El 1 es el de la v1.4: mismo formato, con un solo Cover 3. Se traduce al leerlo.
  if (![1, SCHEMA_VERSION].includes(file.schemaVersion as number) || !isPlainData(file) || !isRecord(stores)) return damaged
  if (Object.keys(stores).sort().join() !== 'verify,whiteboard') return damaged
  if (typeof appVersion !== 'string' || typeof exportedAt !== 'string' || Number.isNaN(Date.parse(exportedAt))) return damaged

  const board = cleanBoard(stores.whiteboard)
  const verify = cleanVerify(stores.verify)
  if (!board.state || !board.intact || !verify.state || !verify.intact) return damaged
  const { formationId, defense } = board.state.doc
  if (!has(FORMATIONS, formationId)) return damaged
  if (defense && !(has(FRONTS, defense.frontId) && has(COVERAGES, defense.coverageId))) return damaged

  return { ok: true, backup: { exportedAt: new Date(exportedAt), appVersion, whiteboard: board.state, verify: verify.state } }
}

/**
 * `add` suma marcas y notas; si chocan, quedan las de este iPad, y la Pizarra no se toca porque es una sola.
 * `replace` cambia todo. Regresa false si no hubo espacio: entonces todo queda como estaba.
 */
export function applyBackup(backup: Backup, mode: 'add' | 'replace'): boolean {
  if (mode === 'replace') {
    if (!replaceStored({ [KEYS.whiteboard]: backup.whiteboard, [KEYS.verify]: backup.verify })) return false
    // Los stores se recargan antes del siguiente toque: si no, guardarían encima lo viejo.
    void useBoardStore.persist.rehydrate()
  } else {
    const mine = current().verify
    const combos = new Set([...Object.keys(backup.verify.rows), ...Object.keys(mine.rows)])
    const rows = Object.fromEntries([...combos].map((c) => [c, { ...backup.verify.rows[c], ...mine.rows[c] }]))
    if (!replaceStored({ [KEYS.verify]: { ...mine, rows, notes: { ...backup.verify.notes, ...mine.notes } } })) return false
  }
  void useVerifyStore.persist.rehydrate()
  return true
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Lo que trae un respaldo, para decidir antes de importar. */
export function summary({ whiteboard: { doc }, verify }: Pick<Backup, 'whiteboard' | 'verify'>): string[] {
  const marks = Object.values(verify.rows).reduce((n, r) => n + Object.keys(r).length, 0)
  const notes = Object.values(verify.notes).filter((n) => n.text.trim()).length
  const formation = FORMATIONS.find((f) => f.id === doc.formationId)?.name ?? doc.formationId
  return [
    `Pizarra: ${formation}, ${plural(Object.keys(doc.routes).length, 'ruta', 'rutas')} y ${plural(doc.strokes.length, 'trazo', 'trazos')}`,
    `Verificar: ${plural(marks, 'marca', 'marcas')} y ${plural(notes, 'nota de cover', 'notas de cover')}`,
  ]
}

export const currentSummary = () => summary(current())
