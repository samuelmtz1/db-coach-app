import { OL_SPACING as OL } from '../../engine/geometry'
import type { Formation } from '../../engine/types'

// Stack 2x2: en cada lado, un receptor en la línea y otro justo detrás.
// El de atrás se dibuja 1 yd por dentro: así el de la línea es el #1 y se ven los dos.
export const stack: Formation = {
  id: 'stack',
  name: 'Stack 2x2',
  available: true,
  symmetric: true,
  players: [
    { id: 'LT', label: '', x: { from: 'ball', dx: -2 * OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'LG', label: '', x: { from: 'ball', dx: -OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'C', label: '', x: { from: 'ball', dx: 0 }, y: -0.9, eligible: false, lineman: true },
    { id: 'RG', label: '', x: { from: 'ball', dx: OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'RT', label: '', x: { from: 'ball', dx: 2 * OL }, y: -0.9, eligible: false, lineman: true },
    { id: 'QB', label: 'QB', x: { from: 'ball', dx: 0 }, y: -5, eligible: false, backfield: true },
    { id: 'RB', label: 'RB', x: { from: 'ball', dx: 2.3 }, y: -5, eligible: true, backfield: true },
    { id: 'X', label: 'X', x: { from: 'ball', dx: -12.5 }, y: -1, eligible: true },
    { id: 'H', label: 'H', x: { from: 'ball', dx: -11.5 }, y: -3.2, eligible: true },
    { id: 'Y', label: 'Y', x: { from: 'ball', dx: 11.5 }, y: -3.2, eligible: true },
    { id: 'Z', label: 'Z', x: { from: 'ball', dx: 12.5 }, y: -1, eligible: true },
  ],
}
