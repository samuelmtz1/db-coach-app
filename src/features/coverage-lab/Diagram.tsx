import { DefenseLayer } from '../../components/field/DefenseLayer'
import { Field } from '../../components/field/Field'
import { Ball, Defender, OffensePlayer } from '../../components/field/Players'
import type { DefenseSnapshot, Phase, Point } from '../../engine/types'

interface Props {
  snap: DefenseSnapshot
  phase: Phase
  selectedId: string | null
  onSelect: (id: string) => void
  label: string
  /** Si existe, en pre-snap los defensores se pueden arrastrar. */
  onMove?: (id: string, to: Point) => void
  /** Modo Comparar: los defensores de este set quedan resaltados y el resto se atenúa. */
  highlight?: Set<string>
}

export function Diagram({ snap, phase, selectedId, onSelect, label, onMove, highlight }: Props) {
  return (
    <Field label={label}>
      <DefenseLayer
        snap={snap}
        phase={phase}
        selectedId={selectedId}
        highlight={highlight}
        under={
          <>
            {snap.offense.map((p) => (
              <OffensePlayer key={p.id} player={p} />
            ))}
            <Ball at={snap.ball} />
          </>
        }
        renderDefender={(d, at) => (
          <Defender
            key={d.id}
            d={d}
            at={at}
            selected={d.id === selectedId}
            dimmed={Boolean(highlight && !highlight.has(d.id))}
            marked={Boolean(highlight?.has(d.id))}
            onSelect={onSelect}
            onMove={phase === 'post' ? undefined : onMove}
          />
        )}
      />
    </Field>
  )
}
