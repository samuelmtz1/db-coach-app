import type { ReactNode } from 'react'
import { cardFor } from '../../data/cards'
import { defenderName } from '../../data/positions'
import type { DefenseSnapshot, ResolvedDefender } from '../../engine/types'

/** Lo que se le explica a un defensor: qué le toca, qué cambia con el ajuste y su ficha. `tv` = letra para leer de lejos. */
export function DbCard({ d, snap, action, tv }: { d: ResolvedDefender; snap: DefenseSnapshot; action: ReactNode; tv?: boolean }) {
  const card = cardFor(d, snap)
  const parts = [
    ['Ojos', card.eyes],
    ['Leverage', card.leverage],
    ['Ayuda', card.help],
    ['Error común', card.mistake],
  ]
  return (
    <div className="grid content-start gap-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className={`min-w-0 font-display leading-tight font-bold ${tv ? 'text-2xl' : 'text-xl'}`} aria-live="polite">
          {defenderName(d.id, d.pos)}
          <span className={`block font-semibold text-muted ${tv ? 'text-tv-control' : 'text-base'}`}>
            {d.roleLabel}
            {d.hybrid && ' (híbrido)'}
          </span>
        </h3>
        {action}
      </div>
      {d.note && (
        <p className={`border-y border-line py-3 ${tv ? 'text-lg' : ''}`}>
          <span className="font-display font-bold">Con ajuste: </span>
          {d.note}
        </p>
      )}
      <dl className={`grid gap-3 leading-snug lg:grid-cols-1 portrait:sm:grid-cols-2 ${tv ? 'text-lg' : 'text-base'}`}>
        {parts.map(([name, text]) => (
          <div key={name}>
            <dt className={`font-display font-semibold text-muted ${tv ? 'text-base' : 'text-sm'}`}>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
