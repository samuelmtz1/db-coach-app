// Los botones de la app. Los grupos de opciones viven en OptionGroup y SnapToggle.

const off = 'disabled:border-transparent disabled:bg-transparent disabled:text-muted/70'
/** Amarillo mientras está prendido, por aria-pressed o data-on. */
const on =
  'aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-ink data-on:border-accent data-on:bg-accent data-on:text-ink'

/** Acción sobre el campo o la página. */
export const barButton = `min-h-11 rounded-lg border border-line bg-panel px-4 font-display text-lg font-bold whitespace-nowrap transition-colors hover:border-muted active:bg-line ${off}`

/** El mismo, cuando se queda prendido (Lápiz). */
export const toggleButton = `${barButton} ${on}`

/** Acción dentro de un panel. */
export const panelButton = `min-h-11 rounded-md border border-line bg-panel-2 px-2 font-display text-base font-semibold transition-colors hover:border-muted active:bg-line ${off}`

const primary = 'border border-text bg-text text-ink transition-opacity hover:opacity-90 active:opacity-80'

/** La acción principal: una por pantalla. Texto oscuro sobre claro, porque el amarillo ya significa "elegido". */
export const primaryButton = `inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-display text-lg font-bold whitespace-nowrap ${primary} disabled:border-line disabled:bg-transparent disabled:text-muted disabled:opacity-100`

const tv = 'min-h-12 rounded-md px-3 font-display text-tv-control leading-none font-bold whitespace-nowrap'

/** Presentar y Quiz: 48 px y letra de TV. */
export const tvButton = `${tv} border border-line bg-panel-2 transition-colors hover:border-muted active:bg-line ${off} ${on}`
export const tvPrimaryButton = `${tv} ${primary}`
