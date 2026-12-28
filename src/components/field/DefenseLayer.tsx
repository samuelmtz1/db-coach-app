import type { ReactNode } from 'react'
import { placeZoneLabels } from '../../engine/labels'
import type { DefenseSnapshot, Phase, Point, ResolvedDefender } from '../../engine/types'
import { DropLine, ManLine, RoleLine, ZoneLabel, ZoneShape } from './Overlays'
import { Ghost } from './Players'

/** Opacidad de lo que no cambia cuando hay resaltado. */
const DIMMED = 0.28

interface Props {
  snap: DefenseSnapshot
  phase: Phase
  selectedId?: string | null
  /** Modo Comparar: los defensores de este set quedan resaltados y lo demás se atenúa. */
  highlight?: Set<string>
  /** Lo que va entre las zonas y las líneas (la ofensiva en Coberturas). */
  under?: ReactNode
  renderDefender: (d: ResolvedDefender, at: Point) => ReactNode
  /** Lo que va encima de los defensores y debajo de los nombres de zona (los dibujos del whiteboard). */
  children?: ReactNode
}

/**
 * La defensa en el campo, igual en Coberturas, Comparar, Verificar y Whiteboard.
 * Pre-snap: solo alineación. Post-snap: zonas, drops, man, rush y blitz.
 */
export function DefenseLayer({ snap, phase, selectedId, highlight, under, renderDefender, children }: Props) {
  const post = phase === 'post'
  const dimmed = (id: string) => Boolean(highlight && !highlight.has(id))
  const op = (id: string) => (dimmed(id) ? DIMMED : undefined)
  // Las zonas resaltadas se pintan al final para que queden encima de las atenuadas.
  const zones = post
    ? snap.defense.filter((d) => d.zone).sort((a, b) => Number(dimmed(b.id)) - Number(dimmed(a.id)))
    : []
  const receivers = new Map(snap.offense.map((p) => [p.id, p.pos]))

  const line = (d: ResolvedDefender) => {
    if (d.kind === 'zone') {
      return (
        <>
          <Ghost at={d.pre} />
          <DropLine from={d.pre} to={d.post} />
        </>
      )
    }
    if (d.kind === 'man') {
      const target = d.manTargetId && receivers.get(d.manTargetId)
      return target ? <ManLine from={d.pre} to={target} /> : null
    }
    return <RoleLine kind={d.kind} from={d.pre} to={d.post} />
  }

  return (
    <>
      <g pointerEvents="none">
        {zones.map((d) => (
          <g key={d.id} opacity={op(d.id)}>
            <ZoneShape zone={d.zone!} highlighted={d.id === selectedId} />
          </g>
        ))}
      </g>

      {under}

      <g pointerEvents="none">
        {post
          ? snap.defense.map((d) => (
              <g key={d.id} opacity={op(d.id)}>
                {line(d)}
              </g>
            ))
          : // La silueta marca dónde lo pone la regla cuando el coach lo movió.
            snap.defense.filter((d) => d.moved).map((d) => <Ghost key={d.id} at={d.auto} />)}
      </g>

      {snap.defense.map((d) => renderDefender(d, post && d.kind === 'zone' ? d.post : d.pre))}

      {children}

      {/* Los nombres van hasta arriba: nada los tapa. */}
      <g pointerEvents="none">
        {post &&
          placeZoneLabels(snap).map((l) => (
            <g key={l.id} opacity={op(l.id)}>
              <ZoneLabel label={l} />
            </g>
          ))}
      </g>
    </>
  )
}
