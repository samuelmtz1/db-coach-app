interface Props<T extends string> {
  label: string
  value: T
  onChange: (value: T) => void
  options: readonly T[]
}

/** Elige qué parte de un panel se ve. Sin el amarillo: ese se reserva para lo elegido dentro del panel. */
export function SegmentedSwitch<T extends string>({ label, value, onChange, options }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col rounded-lg border border-line p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={o === value}
          onClick={() => onChange(o)}
          className="min-h-11 rounded-md font-display text-lg font-bold text-muted transition-colors hover:text-text active:bg-line aria-pressed:bg-panel-2 aria-pressed:text-text"
        >
          {o}
        </button>
      ))}
    </div>
  )
}
