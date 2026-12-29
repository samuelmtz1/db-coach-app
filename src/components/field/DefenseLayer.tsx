import type { ReactNode } from 'react'
import { isShown } from '../../engine/conceal'
import type { FieldView } from '../../engine/focus'
import { LABEL_SIZE, placeZoneLabels } from '../../engine/labels'
import type { DefenseSnapshot, HiddenDefender, HiddenSnapshot, Phase, Point, ResolvedDefender } from '../../engine/types'
import { DropLine, HelpLine, ManLine, RoleLine, ZoneLabel, ZoneShape } from './Overlays'
import { Ghost } from './Players'

export type AnySnapshot = DefenseSnapshot | HiddenSnapshot
export type AnyDefender = ResolvedDefender | HiddenDefender

/** Opacidad de las zonas y líneas de lo atenuado. */
const DIMMED = 0.28

/** Letra de los nombres de zona en Presentar y Quiz, que se leen desde el fondo del salón. */
export const TV_LABEL_SIZE = 1.35

/** Dónde se dibuja un defensor en cada momento. */
export const defenderAt = (d: AnyDefender, phase: Phase): Point => (phase === 'post' && isShown(d) ? d.spot : d.pre)

const isShownSnapshot = (s: AnySnapshot): s is DefenseSnapshot => s.defense.every(isShown)

interface Props {
  snap: AnySnapshot
  phase: Phase
  selectedId?: string | null
  /** Defensores atenuados, con sus zonas y líneas. */
  dimmed?: Set<string>
  view?: FieldView
  tv?: boolean
  /** Lo que va entre las zonas y las líneas (la ofensiva en Coberturas). */
  under?: ReactNode
  renderDefender: (d: AnyDefender, at: Point) => ReactNode
  /** Lo que va encima de los defensores y debajo de los nombres de zona (los dibujos del whiteboard). */
  children?: ReactNode
}

/**
 * La defensa en el campo, igual en todas las pantallas.
 * Pre-snap: solo alineación. Post-snap: zonas, drops, man, rush y blitz.
 */
export function DefenseLayer({ snap, phase, selectedId, dimmed, view, tv, under, renderDefender, children }: Props) {
  const shown = isShownSnapshot(snap) ? snap : null
  const post = phase === 'post' ? shown : null
  const op = (id: string) => (dimmed?.has(id) ? DIMMED : undefined)
  // Las zonas a la vista se pintan al final para que queden encima de las atenuadas.
  const zones = post
    ? post.defense.filter((d) => d.zone).sort((a, b) => Number(dimmed?.has(b.id) ?? false) - Number(dimmed?.has(a.id) ?? false))
    : []
  const labelSize = tv ? TV_LABEL_SIZE : LABEL_SIZE
  const receivers = new Map(snap.offense.map((p) => [p.id, p.post ?? p.pos]))

  const line = (d: ResolvedDefender) => {
    if (d.kind === 'zone') {
      return (
        <>
          <Ghost at={d.pre} />
          <DropLine from={d.pre} to={d.post} />
          {d.movedPost && <Ghost at={d.post} />}
        </>
      )
    }
    const target = d.manTargetId && receivers.get(d.manTargetId)
    return (
      <>
        {d.movedPost && <Ghost at={d.pre} />}
        {d.kind !== 'man' ? <RoleLine kind={d.kind} from={d.spot} to={d.post} /> : target && <ManLine from={d.spot} to={target} />}
      </>
    )
  }

  const help = (d: ResolvedDefender) =>
    d.help?.to.map((id) => receivers.get(id)).map((at, i) => at && <HelpLine key={i} kind={d.help!.kind} text={d.help!.text} from={d.spot} to={at} size={labelSize} />)

  return (
    <>
      <g pointerEvents="none">
        {zones.map((d) => (
          <g key={d.id} opacity={op(d.id)}>
            <ZoneShape zone={d.zone!} highlighted={d.id === selectedId} open={d.window} />
          </g>
        ))}
      </g>

      {under}

      <g pointerEvents="none">
        {post
          ? post.defense.map((d) => (
              <g key={d.id} opacity={op(d.id)}>
                {line(d)}
                {help(d)}
              </g>
            ))
          : // La silueta marca dónde lo pone la regla cuando el coach lo movió.
            snap.defense.filter((d) => d.moved).map((d) => <Ghost key={d.id} at={d.auto} />)}
      </g>

      {snap.defense.map((d) => renderDefender(d, defenderAt(d, phase)))}

      {children}

      {/* Los nombres van hasta arriba: nada los tapa. */}
      <g pointerEvents="none">
        {post &&
          placeZoneLabels(post, { view, size: labelSize }).map((l) => (
            <g key={l.id} opacity={op(l.id)}>
              <ZoneLabel label={l} size={labelSize} />
            </g>
          ))}
      </g>
    </>
  )
}
