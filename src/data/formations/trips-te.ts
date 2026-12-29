import { OL_SPACING as OL } from '../../engine/geometry'
import type { Formation } from '../../engine/types'

// Trips con TE: el TE pegado a la derecha es el #3, con H en el slot y Z abierto. X solo del otro lado.
export const tripsTe: Formation = {
  id: 'trips-te',
  name: 'Trips con TE',
  available: true,
  players: [
    { id: 'LT', label: '', x: { from: 'ball', dx: -2 * OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'LG', label: '', x: { from: 'ball', dx: -OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'C', label: '', x: { from: 'ball', dx: 0 }, y: -0.9, eligible: false, lineman: true },
    { id: 'RG', label: '', x: { from: 'ball', dx: OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'RT', label: '', x: { from: 'ball', dx: 2 * OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'TE', label: 'TE', x: { from: 'ball', dx: 3 * OL }, y: -0.9, eligible: true },
    { id: 'QB', label: 'QB', x: { from: 'ball', dx: 0 }, y: -5, eligible: false, backfield: true },
    { id: 'RB', label: 'RB', x: { from: 'ball', dx: -2.3 }, y: -5, eligible: true, backfield: true },
    { id: 'X', label: 'X', x: { from: 'sideline', side: 'L', d: 6 }, y: -1, eligible: true },
    { id: 'H', label: 'H', x: { from: 'ball', dx: 10.5 }, y: -2, eligible: true },
    { id: 'Z', label: 'Z', x: { from: 'ball', dx: 15 }, y: -2, eligible: true },
  ],
}
