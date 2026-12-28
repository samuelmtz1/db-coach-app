import type { Point } from '../../engine/types'
import { FIELD_COLORS } from '../../data/theme'
import { sy } from './Field'

interface Props {
  points: Point[]
  color: string
  dashed?: boolean
  /** Borde oscuro, para que se lea sobre las zonas del mismo color. */
  cased?: boolean
}

/** Un trazo hecho a mano. */
export function StrokeLine({ points, color, dashed, cased }: Props) {
  const line = {
    points: points.map((p) => `${p.x},${sy(p.y)}`).join(' '),
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeDasharray: dashed ? '0.8 0.6' : undefined,
  } as const
  return (
    <>
      {cased && <polyline {...line} stroke={FIELD_COLORS.casing} strokeWidth={0.55} />}
      <polyline {...line} stroke={color} strokeWidth={0.3} />
    </>
  )
}

/** Los trazos del lápiz temporal, encima de todo. */
export function SketchLines({ strokes }: { strokes: Point[][] }) {
  return (
    <g pointerEvents="none" aria-hidden="true" data-testid="sketch">
      {strokes.map((points, i) => (
        <StrokeLine key={i} points={points} color={FIELD_COLORS.selected} cased />
      ))}
    </g>
  )
}
