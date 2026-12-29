import type { Focus } from '../../engine/focus'
import type { Hash } from '../../engine/types'

export const HASH_OPTIONS: { value: Hash; label: string }[] = [
  { value: 'L', label: 'Hash izq.' },
  { value: 'M', label: 'Centro' },
  { value: 'R', label: 'Hash der.' },
]

export const FOCUS_OPTIONS: { value: Focus; label: string; hint: string }[] = [
  { value: 'all', label: 'Todo', hint: 'El campo completo' },
  { value: 'S', label: 'Strong', hint: 'El lado strong, más grande' },
  { value: 'W', label: 'Weak', hint: 'El lado weak, más grande' },
  { value: 'DB', label: 'Solo DBs', hint: 'Atenúa a la línea y a los linebackers' },
]
