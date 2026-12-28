import type { ReactNode } from 'react'

/**
 * Título del campo y una línea de detalle, siempre del mismo alto. En teléfono el título
 * tiene reservados dos renglones; en iPad y TV cabe en uno.
 */
export function FieldHeading({ title, detail }: { title: ReactNode; detail?: ReactNode }) {
  return (
    <div className="mb-2">
      <h2 className="line-clamp-2 min-h-[2lh] font-display text-2xl font-bold leading-tight sm:line-clamp-1 sm:min-h-[1lh] sm:text-3xl">
        {title}
      </h2>
      <p className="line-clamp-2 min-h-[2lh] text-sm text-muted sm:line-clamp-1 sm:min-h-[1lh]" aria-live="polite">
        {detail}
      </p>
    </div>
  )
}
