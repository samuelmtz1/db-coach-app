import type { Point } from '../../engine/types'

/**
 * Píxeles que hay que recorrer para que un toque cuente como arrastre. El dedo siempre resbala
 * un poco al tocar: con menos de una yarda en pantalla, el toque solo selecciona.
 */
export const dragThreshold = (pointerType: string) => (pointerType === 'mouse' ? 5 : 14)

/** De píxeles de pantalla a yardas del campo. */
export function toField(svg: SVGSVGElement | null | undefined, clientX: number, clientY: number): Point | null {
  const ctm = svg?.getScreenCTM()
  if (!ctm) return null
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
  return { x: p.x, y: -p.y }
}

/**
 * Un solo dedo manda a la vez. Mientras alguien tiene el turno, los demás toques
 * (la palma, otro dedo) no dibujan ni mueven nada.
 */
export class PointerTurn {
  private active: { id: number; type: string } | null = null

  take(e: { pointerId: number; pointerType: string; isPrimary: boolean }): boolean {
    // Un toque primario del mismo tipo significa que el anterior ya terminó, aunque no llegara su aviso.
    const stale = this.active?.type === e.pointerType && e.isPrimary
    if (this.active && !stale) return false
    if (!e.isPrimary) return false
    this.active = { id: e.pointerId, type: e.pointerType }
    return true
  }

  release(e: { pointerId: number }) {
    if (this.active?.id === e.pointerId) this.active = null
  }
}
