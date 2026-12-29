import { OptionGroup } from '../../components/ui/OptionGroup'
import { FORMATIONS } from '../../data/formations'

interface Props {
  formationId: string
  flipped?: boolean
  onChange: (flipped: boolean) => void
}

/** Hacia qué lado va la formación. En una formación igual de los dos lados, queda deshabilitado y dice por qué. */
export function SideOption({ formationId, flipped = false, onChange }: Props) {
  const formation = FORMATIONS.find((f) => f.id === formationId)
  const fixed = !formation || Boolean(formation.symmetric)
  return (
    <OptionGroup<'L' | 'R'>
      label="Lado de la formación"
      value={flipped ? 'L' : 'R'}
      onChange={(side) => onChange(side === 'L')}
      columns={2}
      muted={fixed}
      options={[
        { value: 'L', label: 'Izquierda', disabled: fixed },
        { value: 'R', label: 'Derecha', disabled: fixed },
      ]}
      note={fixed ? `${formation?.name ?? 'Esta formación'} es igual de los dos lados.` : 'Hacia dónde van los tres receptores o el TE.'}
      noteLines={2}
    />
  )
}
