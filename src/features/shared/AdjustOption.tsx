import { OptionGroup } from '../../components/ui/OptionGroup'
import type { adjustmentFor } from '../../data/adjustments'

interface Props {
  /** El ajuste que toca contra esta ofensiva, o por qué no hay. */
  found: ReturnType<typeof adjustmentFor>
  adjusted?: boolean
  onChange: (adjusted: boolean) => void
  concealed?: boolean
}

/** Base o Con ajuste. La elección se recuerda: si la formación no tiene ajuste, se ve en Base y dice por qué. */
export function AdjustOption({ found: { adjustment, reason }, adjusted = false, onChange, concealed }: Props) {
  const off = concealed || !adjustment
  const on = adjusted && Boolean(adjustment)
  return (
    <OptionGroup<'base' | 'on'>
      label="Ajuste"
      value={on ? 'on' : 'base'}
      onChange={(v) => onChange(v === 'on')}
      columns={2}
      muted={off}
      options={[
        { value: 'base', label: 'Base', disabled: off },
        { value: 'on', label: 'Con ajuste', disabled: off },
      ]}
      note={concealed ? 'Se puede cambiar con la respuesta a la vista.' : (reason ?? (on ? adjustment!.explain : `Hay ajuste: ${adjustment!.title}.`))}
      noteLines={4}
    />
  )
}
