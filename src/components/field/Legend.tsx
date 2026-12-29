import { FIELD_COLORS, ZONE_COLORS } from '../../data/theme'
import { RoleLine, type LineKind } from './Overlays'

const ZONES = [
  { label: 'Deep', color: ZONE_COLORS.deep },
  { label: 'Hook/Curl', color: ZONE_COLORS.hook },
  { label: 'Flat · Curl/Flat', color: ZONE_COLORS.flat },
]

const LINES: { label: string; kind: LineKind }[] = [
  { label: 'Drop', kind: 'drop' },
  { label: 'Man', kind: 'man' },
  { label: 'Rush', kind: 'rush' },
  { label: 'Blitz', kind: 'blitz' },
  { label: 'Ayuda del ajuste', kind: 'help' },
]

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-label="Leyenda">
      {ZONES.map((it) => (
        <li key={it.label} className="flex items-center gap-2">
          <span
            className="inline-block h-3 w-5 rounded-full border-2"
            style={{ borderColor: it.color, background: `${it.color}55` }}
            aria-hidden="true"
          />
          {it.label}
        </li>
      ))}
      {LINES.map((it) => (
        <li key={it.kind} className="flex items-center gap-2">
          {/* El mismo trazo que en el campo, sobre el mismo pasto. */}
          <svg viewBox="0 0 4 1.4" width={52} height={18} className="rounded-sm" aria-hidden="true">
            <rect width={4} height={1.4} fill={FIELD_COLORS.grassA} />
            <RoleLine kind={it.kind} from={{ x: 0.3, y: -0.7 }} to={{ x: 3.6, y: -0.7 }} />
          </svg>
          {it.label}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span
          className="inline-grid h-5 w-5 place-items-center rounded-full border-2 border-dashed bg-[#0f1724] font-display text-[0.7rem] font-bold leading-none"
          style={{ borderColor: ZONE_COLORS.deep, color: FIELD_COLORS.hybridText }}
          aria-hidden="true"
        >
          SP
        </span>
        Híbrido (LB en rol de DB)
      </li>
    </ul>
  )
}
