import type { ReactNode } from 'react'
import { isShown } from '../../engine/conceal'
import type { HiddenDefender, Point, ResolvedDefender } from '../../engine/types'
import { FIELD_COLORS, colorFor } from '../../data/theme'
import { position } from '../../data/positions'
import { sy } from './Field'

const R = 1.05

interface MarkProps {
  id: string
  at: Point
  /** Nombre para el lector de pantalla. Sin él, el jugador es solo dibujo y no se puede tocar. */
  label?: string
  selected?: boolean
  dimmed?: boolean
  /** Halo blanco: cambia respecto al otro campo (Comparar). */
  marked?: boolean
  draggable?: boolean
  dragging?: boolean
  children: ReactNode
}

/** Un jugador en el campo. Los toques los resuelve `useFieldGestures` por su `data-player`. */
export function PlayerMark({ id, at, label, selected = false, dimmed, marked, draggable, dragging, children }: MarkProps) {
  const interactive = label !== undefined
  return (
    <g
      className={['player-move outline-none', draggable && 'draggable', dragging && 'is-dragging'].filter(Boolean).join(' ')}
      style={{ transform: `translate(${at.x}px, ${sy(at.y)}px)`, opacity: dimmed ? 0.35 : undefined }}
      data-player={id}
      {...(interactive
        ? { role: 'button', tabIndex: 0, 'aria-pressed': selected, 'aria-label': `${label}${draggable ? '. Flechas para moverlo' : ''}` }
        : { 'aria-hidden': true })}
    >
      {/* Área táctil más grande que el círculo visible. */}
      <circle r={2} fill="transparent" />
      {marked && <circle r={R + 0.45} fill="none" stroke={FIELD_COLORS.changed} strokeWidth={0.2} />}
      {selected && <circle r={R + (marked ? 0.9 : 0.6)} fill="none" stroke={FIELD_COLORS.selected} strokeWidth={0.22} />}
      <circle className="focus-ring" r={R + 0.75} fill="none" stroke={FIELD_COLORS.selected} strokeWidth={0.25} />
      {children}
    </g>
  )
}

export function OffenseGlyph({ label, lineman }: { label: string; lineman: boolean }) {
  return (
    <>
      <circle r={lineman ? 0.85 : 1} fill={FIELD_COLORS.offense} stroke="#1b1f24" strokeWidth={0.12} />
      {label && (
        <text
          fontSize={label.length > 1 ? 0.8 : 0.95}
          fontWeight={700}
          fill={FIELD_COLORS.offenseText}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {label}
        </text>
      )}
    </>
  )
}

/** Nombre de un jugador ofensivo para el lector de pantalla. Los de la línea no llevan letra en el campo. */
export const offenseName = (p: { id: string; label: string }) => p.label || p.id

export function Ball({ at }: { at: Point }) {
  return <ellipse cx={at.x} cy={sy(at.y) - 0.1} rx={0.32} ry={0.5} fill="#8a4b22" stroke="#f4f4f0" strokeWidth={0.06} aria-hidden="true" />
}

/**
 * El círculo del defensor: anillo del color de su responsabilidad, punteado si es híbrido.
 * Con la respuesta oculta, todos llevan el mismo anillo neutro.
 */
export function DefenderGlyph({ d, tv = false }: { d: ResolvedDefender | HiddenDefender; tv?: boolean }) {
  const pos = position(d.pos)
  const hybrid = isShown(d) && d.hybrid
  const [one, two] = tv ? [1.15, 0.95] : [1, 0.85]
  return (
    <>
      <circle
        r={R}
        fill={FIELD_COLORS.defense}
        stroke={isShown(d) ? colorFor(d.kind, d.zone?.family) : FIELD_COLORS.ringHidden}
        strokeWidth={0.3}
        strokeDasharray={hybrid ? '0.42 0.28' : undefined}
      />
      <text
        fontSize={pos.short.length > 1 ? two : one}
        fontWeight={700}
        fill={hybrid ? FIELD_COLORS.hybridText : '#ffffff'}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {pos.short}
      </text>
    </>
  )
}

/** Silueta punteada: dónde estaba antes del snap, o dónde lo pone la regla si lo movieron a mano. */
export function Ghost({ at }: { at: Point }) {
  return (
    <circle
      cx={at.x}
      cy={sy(at.y)}
      r={R}
      fill="none"
      stroke="#ffffff"
      strokeOpacity={0.45}
      strokeWidth={0.12}
      strokeDasharray="0.3 0.25"
      aria-hidden="true"
    />
  )
}
