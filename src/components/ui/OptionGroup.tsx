export interface Option<T extends string> {
  value: T
  label: string
  disabled?: boolean
  hint?: string
}

interface Props<T extends string> {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  columns?: Columns
  note?: string
  /** Renglones reservados, para notas que cambian de largo y empujarían lo de abajo. */
  noteLines?: Lines
  /** Sin opción marcada: el grupo no aplica, o la respuesta está oculta. */
  muted?: boolean
}

type Columns = 2 | 3 | 4 | 5 | 6
type Lines = 1 | 2 | 3 | 4

// Clases completas (no armadas con template strings) para que Tailwind las encuentre.
const GRID: Record<Columns, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-3 sm:grid-cols-6',
}

const LINES: Record<Lines, string> = { 1: '', 2: 'min-h-[2lh]', 3: 'min-h-[3lh]', 4: 'min-h-[4lh]' }

/** Grupo de botones excluyentes (tipo radio), cómodo para el dedo en iPad. */
export function OptionGroup<T extends string>({ label, value, options, onChange, columns = 3, note, noteLines = 1, muted }: Props<T>) {
  return (
    <fieldset>
      <legend className="mb-2 font-display text-sm font-semibold tracking-wide text-muted">{label}</legend>
      <div className={`grid gap-1.5 ${GRID[columns]}`}>
        {options.map((o) => {
          const active = !muted && o.value === value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              disabled={o.disabled}
              title={o.hint}
              onClick={() => onChange(o.value)}
              className={[
                'min-h-11 rounded-md border px-2 font-display text-base font-semibold transition-colors',
                active
                  ? 'border-accent bg-accent text-ink'
                  : 'border-line bg-panel-2 text-text hover:border-muted active:bg-line',
                'disabled:border-transparent disabled:bg-transparent disabled:text-muted/60',
              ].join(' ')}
            >
              {o.label}
            </button>
          )
        })}
      </div>
      {note && <p className={`mt-1.5 text-xs text-muted ${LINES[noteLines]}`}>{note}</p>}
    </fieldset>
  )
}
