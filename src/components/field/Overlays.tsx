import type { ReactNode } from 'react'
import type { PlacedLabel } from '../../engine/labels'
import type { Help, Point, ResolvedZone } from '../../engine/types'
import { FIELD_COLORS, ROLE_COLORS, ZONE_COLORS } from '../../data/theme'
import { sy } from './Field'

/** `open`: su defensor ya no está ahí. Contorno blanco punteado y casi sin color, para que se vea el hueco. */
export function ZoneShape({ zone, highlighted, open = false }: { zone: ResolvedZone; highlighted: boolean; open?: boolean }) {
  const color = ZONE_COLORS[zone.family]
  return (
    <g className="fade-in" clipPath="url(#field-clip)" aria-hidden="true" data-window={open || undefined}>
      <ellipse
        cx={zone.center.x}
        cy={sy(zone.center.y)}
        rx={zone.rx}
        ry={zone.ry}
        fill={color}
        fillOpacity={open ? 0.08 : highlighted ? 0.45 : 0.24}
        stroke={open ? '#ffffff' : color}
        strokeOpacity={open ? 1 : 0.9}
        strokeWidth={open || highlighted ? 0.3 : 0.15}
        strokeDasharray={open ? '0.9 0.6' : undefined}
      />
    </g>
  )
}

export const ZoneLabel = ({ label, size }: { label: PlacedLabel; size: number }) => (
  <FieldText className="zone-label" text={label.text} at={label.at} size={size} />
)

/** Texto blanco con borde oscuro, legible sobre el pasto y sobre las zonas. */
function FieldText({ text, at, size, className = '' }: { text: string; at: Point; size: number; className?: string }) {
  return (
    <text
      className={`${className} fade-in`}
      x={at.x}
      y={sy(at.y)}
      fontSize={size}
      fontWeight={700}
      fill="#ffffff"
      stroke={FIELD_COLORS.casing}
      strokeWidth={0.25}
      paintOrder="stroke"
      textAnchor="middle"
      dominantBaseline="central"
      aria-hidden="true"
    >
      {text}
    </text>
  )
}

export type LineKind = 'drop' | 'rush' | 'blitz' | 'man' | 'help'

/**
 * Cada tipo de línea se reconoce por su trazo, no solo por su color.
 * `cased`: borde oscuro para lo que se pierde sobre el pasto (man, blitz) o sobre la línea ofensiva (rush).
 */
const LINES: Record<LineKind, { color: string; width: number; dash?: string; opacity?: number; cased?: boolean }> = {
  drop: { color: '#ffffff', width: 0.18, dash: '0.5 0.3', opacity: 0.9 },
  rush: { color: ROLE_COLORS.rush, width: 0.18, cased: true },
  blitz: { color: ROLE_COLORS.blitz, width: 0.3, dash: '1.2 0.35', cased: true },
  man: { color: ROLE_COLORS.man, width: 0.22, cased: true },
  // La ayuda es condicional: puntos finos, más ligeros que un drop.
  help: { color: '#ffffff', width: 0.16, dash: '0.16 0.32', cased: true },
}

/** Lo que el borde oscuro sobresale de la línea, sumando los dos lados. */
export const CASING = 0.2
/** Radio del punto que marca al receptor en man. */
const DOT_R = 0.38

const along = (from: Point, to: Point, dist: number): Point => {
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return { x: from.x + ((to.x - from.x) / len) * dist, y: from.y + ((to.y - from.y) / len) * dist }
}

/** Línea de `from` a `to`. Drop, rush y blitz terminan en flecha; man, en un punto. */
export function RoleLine({ kind, from, to }: { kind: LineKind; from: Point; to: Point }) {
  const { color, width, dash, opacity, cased } = LINES[kind]
  const line = (p: { stroke: string; strokeWidth: number; strokeDasharray?: string }, end: Point) => (
    <line x1={from.x} y1={sy(from.y)} x2={end.x} y2={sy(end.y)} {...p} />
  )

  let end = to
  let tip: ReactNode
  if (kind === 'man') {
    tip = (
      <circle
        cx={to.x}
        cy={sy(to.y)}
        r={DOT_R}
        fill={color}
        stroke={FIELD_COLORS.casing}
        strokeWidth={CASING / 2}
      />
    )
  } else {
    const size = 0.45 + width * 1.5
    const len = Math.hypot(to.x - from.x, to.y - from.y)
    end = along(from, to, Math.max(0, len - size))
    const [ux, uy] = [(to.x - end.x) / size, (to.y - end.y) / size]
    const corner = (s: number) => `${end.x - uy * s},${sy(end.y + ux * s)}`
    tip = (
      <polygon
        points={`${corner(size / 2)} ${to.x},${sy(to.y)} ${corner(-size / 2)}`}
        fill={color}
        stroke={cased ? FIELD_COLORS.casing : undefined}
        strokeWidth={cased ? CASING : undefined}
        paintOrder="stroke"
      />
    )
  }

  return (
    <g className="fade-in" opacity={opacity} aria-hidden="true">
      {cased && line({ stroke: FIELD_COLORS.casing, strokeWidth: width + CASING }, end)}
      {line({ stroke: color, strokeWidth: width, strokeDasharray: dash }, end)}
      {tip}
    </g>
  )
}

/** Recorrido al drop. Se corta antes del círculo; si el defensor casi no se mueve, no se dibuja. */
export function DropLine({ from, to }: { from: Point; to: Point }) {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  return len < 1.8 ? null : <RoleLine kind="drop" from={from} to={along(from, to, len - 1.25)} />
}

/** Del defensor al borde de su receptor, para no tapar la letra del receptor. */
export function ManLine({ from, to }: { from: Point; to: Point }) {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  return <RoleLine kind="man" from={from} to={along(from, to, Math.max(0, len - 1))} />
}

interface HelpProps {
  kind: Help['kind']
  text: string
  from: Point
  to: Point
  size: number
}

/** Ayuda de un ajuste: del defensor hacia el receptor con el que ayudaría, con su nombre. */
export function HelpLine({ kind, text, from, to, size }: HelpProps) {
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  // En in/out las dos ayudas se cruzan sobre el de la punta: se quedan a medio camino para no taparlo.
  const crossing = kind === 'inOut'
  const at = crossing ? { x: from.x, y: from.y + 1.4 + size / 2 } : { x: to.x, y: to.y - 1.3 - size / 2 }
  return (
    <>
      <RoleLine kind="help" from={from} to={along(from, to, crossing ? len * 0.45 : Math.max(0, len - 1.1))} />
      <FieldText text={text} at={at} size={size} />
    </>
  )
}
