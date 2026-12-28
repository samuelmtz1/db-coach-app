import type { Option } from './OptionGroup'

interface Props<T extends string> {
  label: string
  values: T[]
  options: Option<T>[]
  onChange: (values: T[]) => void
  /** Clases completas de la rejilla. */
  grid: string
}

/** Grupo de botones donde se pueden elegir varios. */
export function CheckGroup<T extends string>({ label, values, options, onChange, grid }: Props<T>) {
  const all = values.length === options.length
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="font-display text-sm font-semibold tracking-wide text-muted" aria-hidden="true">
          {label}
        </span>
        <button
          type="button"
          onClick={() => onChange(all ? [] : options.map((o) => o.value))}
          aria-label={`${all ? 'Quitar todos' : 'Elegir todos'}: ${label}`}
          className="-my-1 min-h-11 px-2 text-sm text-muted underline underline-offset-2 transition-colors hover:text-text active:text-accent"
        >
          {all ? 'Quitar todos' : 'Todos'}
        </button>
      </div>
      <div className={`grid gap-1.5 ${grid}`}>
        {options.map((o) => {
          const on = values.includes(o.value)
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              title={o.hint}
              onClick={() => onChange(options.map((x) => x.value).filter((v) => (v === o.value ? !on : values.includes(v))))}
              className="min-h-11 rounded-md border border-line bg-panel-2 px-2 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-ink"
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
