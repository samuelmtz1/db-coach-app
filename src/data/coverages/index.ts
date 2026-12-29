import type { Coverage } from '../../engine/types'

export const COVERAGES: Coverage[] = [
  {
    id: 'cover-0',
    name: 'Cover 0',
    summary: 'Man sin safety profundo. CBs sobre los #1, el resto en man o blitz.',
    available: true,
  },
  {
    id: 'cover-1',
    name: 'Cover 1',
    summary: 'Man con el FS solo en el centro profundo. Quien se queda sin hombre ayuda en el hole.',
    available: true,
  },
  {
    id: 'cover-2',
    name: 'Cover 2',
    summary: '2 deep halves. CBs en el flat, LBs en hook/curl y hole.',
    available: true,
  },
  {
    id: 'cover-3-sky',
    name: 'Cover 3 Sky',
    family: 'cover-3',
    variant: 'Sky',
    summary: 'CBs y FS en 3 deep thirds. El SS, o el híbrido, toma el curl/flat strong.',
    available: true,
  },
  {
    id: 'cover-3-buzz',
    name: 'Cover 3 Buzz',
    family: 'cover-3',
    variant: 'Buzz',
    summary: 'CBs y FS en 3 deep thirds. El SS baja al hook/curl strong y un LB o el Nickel toma el curl/flat.',
    available: true,
  },
  {
    id: 'cover-3-cloud',
    name: 'Cover 3 Cloud',
    family: 'cover-3',
    variant: 'Cloud',
    summary: 'El CB strong se queda en el flat y un safety cubre su tercio profundo.',
    available: true,
  },
  {
    id: 'cover-4',
    name: 'Cover 4',
    summary: 'Quarters: 4 deep quarters, sin pattern match.',
    available: true,
  },
  {
    id: 'cover-6',
    name: 'Cover 6',
    summary: 'Quarters hacia la strength, Cover 2 (half + CB en el flat) hacia el lado weak.',
    available: true,
  },
]

export interface CoverFamily {
  id: string
  name: string
  /** Los covers de la familia; uno solo si no tiene variantes. */
  covers: Coverage[]
}

/** Un nombre por familia, en el orden del selector. */
export const COVER_FAMILIES: CoverFamily[] = Object.values(
  COVERAGES.reduce<Record<string, CoverFamily>>((all, c) => {
    const id = c.family ?? c.id
    all[id] ??= { id, name: c.variant ? c.name.replace(` ${c.variant}`, '') : c.name, covers: [] }
    all[id].covers.push(c)
    return all
  }, {}),
)

export const familyOf = (coverageId: string): CoverFamily =>
  COVER_FAMILIES.find((f) => f.covers.some((c) => c.id === coverageId)) ?? COVER_FAMILIES[0]

/** En qué frentes la Cover 3 de antes (sin variante) era en realidad Buzz. */
const WAS_BUZZ = ['4-2-5', '3-3-5']

/** La variante que ya se enseñaba en ese frente antes de separarlas. */
export const usualCover3 = (frontId: string) => (WAS_BUZZ.includes(frontId) ? 'cover-3-buzz' : 'cover-3-sky')

/** Los covers guardados hasta la v1.4.1 dicen "cover-3" a secas. */
export const currentCover = (coverageId: unknown, frontId: string): unknown =>
  coverageId === 'cover-3' ? usualCover3(frontId) : coverageId
