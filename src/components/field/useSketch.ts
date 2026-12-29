import { useState } from 'react'
import type { Point } from '../../engine/types'

/** Distancia mínima entre puntos de un trazo a mano, en yardas. */
const PEN_STEP = 0.25

/** Agrega un punto al trazo, si se alejó lo suficiente del anterior. */
export function extendStroke(points: Point[], p: Point): Point[] {
  const last = points[points.length - 1]
  return Math.hypot(last.x - p.x, last.y - p.y) < PEN_STEP ? points : [...points, p]
}

export interface SketchLayer {
  strokes: Point[][]
  /** Solo existe con el lápiz activo. */
  onDraw?: (at: Point, start: boolean) => void
}

/**
 * Lápiz temporal para señalar mientras se explica. No se guarda, y se borra al cambiar de situación
 * (`situation` es su clave). El snap y los jugadores movidos no lo borran.
 */
export function useSketch(situation: string) {
  const [active, setActive] = useState(false)
  const [drawn, setDrawn] = useState<{ situation: string; layers: Record<string, Point[][]> }>({ situation, layers: {} })
  const layers = drawn.situation === situation ? drawn.layers : {}

  const layer = (name = 'main'): SketchLayer => ({
    strokes: layers[name] ?? [],
    onDraw: active
      ? (at, start) =>
          setDrawn((d) => {
            const current = d.situation === situation ? d.layers : {}
            const strokes = current[name] ?? []
            const next = start ? [...strokes, [at, at]] : [...strokes.slice(0, -1), extendStroke(strokes[strokes.length - 1], at)]
            return { situation, layers: { ...current, [name]: next } }
          })
      : undefined,
  })

  return {
    active,
    toggle: () => setActive(!active),
    layer,
    empty: Object.values(layers).every((s) => s.length === 0),
    clear: () => setDrawn({ situation, layers: {} }),
  }
}

export type Sketch = ReturnType<typeof useSketch>
