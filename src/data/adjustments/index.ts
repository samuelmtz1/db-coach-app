import { shapeKind } from '../../engine/adjust'
import type { Adjustment, Shape } from '../../engine/types'
import { COVERAGES } from '../coverages'
import { onReceiver, overBall } from '../roles'

// Ajustes estándar contra Trips (3 receptores de un lado) y Bunch (los 3 apiñados).
// Se escriben por responsabilidad: `who` busca a quien tenga esa zona o ese hombre en cada frente.

const COVER_3 = ['cover-3-sky', 'cover-3-buzz', 'cover-3-cloud']

export const ADJUSTMENTS: Adjustment[] = [
  {
    id: 'man-bunch',
    name: 'Cover 0 y 1 contra Bunch',
    coverages: ['cover-0', 'cover-1'],
    when: 'bunch',
    title: 'In/out contra Bunch',
    explain: 'El de la punta tiene dueño fijo. Los otros dos se reparten: uno toma al que salga hacia afuera y otro al que entre.',
    rules: [
      {
        id: 'afuera',
        who: [{ man: 'S1' }],
        align: onReceiver('S1', 1.5, 5),
        help: { kind: 'inOut', rec: ['S3'], text: '1º afuera' },
        note: 'Toma al primero que salga hacia afuera, sea el #1 o el #3.',
      },
      {
        id: 'punta',
        who: [{ man: 'S2' }],
        align: onReceiver('S2', 0, 3),
        note: 'Se pega al de la punta y no lo cambia con nadie.',
      },
      {
        id: 'adentro',
        who: [{ man: 'S3' }],
        align: onReceiver('S3', -1.5, 5),
        help: { kind: 'inOut', rec: ['S1'], text: '1º adentro' },
        note: 'Toma al primero que entre hacia el centro, sea el #1 o el #3.',
      },
    ],
  },
  {
    id: 'cover-2-trips',
    name: 'Cover 2 contra Trips',
    coverages: ['cover-2'],
    when: 'trips',
    title: 'El Mike corre con el #3',
    explain: 'Con tres de un lado, el safety strong no puede con dos verticales: el Mike se lleva al #3 si corre derecho.',
    rules: [
      {
        id: 'carga',
        // 5-3-3 no tiene a nadie en el hole: ahí lo hace el del hook/curl strong.
        who: [{ type: 'hole', side: 'M' }, { type: 'hookCurl', side: 'S' }],
        align: overBall(1.5, 5, 'S'),
        help: { kind: 'carry', rec: ['S3'], text: 'Corre con el #3' },
        note: 'Se carga al lado strong y corre con el #3 si va vertical. Si el #3 corta, se queda en su zona.',
      },
    ],
  },
  {
    id: 'cover-2-bunch',
    name: 'Cover 2 contra Bunch',
    coverages: ['cover-2'],
    when: 'bunch',
    title: 'Safety más abierto',
    explain: 'El CB se queda en el flat por fuera del bunch y el safety se abre, porque el hoyo está entre los dos.',
    rules: [
      {
        id: 'flat',
        who: [{ type: 'flat', side: 'S' }],
        align: onReceiver('S1', 2, 5),
        note: 'Se queda en el flat, por fuera de los tres. No persigue rutas hacia adentro.',
      },
      {
        id: 'mitad',
        who: [{ type: 'deepHalf', side: 'S' }],
        align: onReceiver('S2', 4, 13),
        note: 'Se abre para llegar a una corner detrás del CB.',
      },
    ],
  },
  {
    id: 'cover-3-trips',
    name: 'Cover 3 contra Trips',
    coverages: COVER_3,
    when: 'trips',
    title: 'Los underneath hacia el #3',
    explain: 'Hay tres receptores de un lado y uno del otro: los de abajo se recorren para no quedar en desventaja.',
    rules: [
      {
        id: 'hook',
        who: [{ type: 'hookCurl', side: 'W' }, { type: 'hookCurl', side: 'M' }],
        toward: { rec: 'S3', pull: 0.35 },
        note: 'Su hook/curl se recorre hacia el #3.',
      },
      {
        id: 'curl-weak',
        who: [{ type: 'curlFlat', side: 'W' }],
        toward: { rec: 'S3', pull: 0.2 },
        note: 'Cierra hacia la caja: cubre el espacio que dejó el hook/curl.',
      },
    ],
  },
  {
    id: 'cover-3-bunch',
    name: 'Cover 3 Sky y Buzz contra Bunch',
    coverages: ['cover-3-sky', 'cover-3-buzz'],
    when: 'bunch',
    title: 'Colchón y overhang por fuera',
    explain: 'El CB se aleja para ver salir a los tres sin chocar con nadie y el overhang se para por fuera del bunch.',
    rules: [
      {
        id: 'tercio',
        who: [{ type: 'deepThird', side: 'S' }],
        align: onReceiver('S1', 2, 10),
        note: 'Más colchón: ve salir a los tres antes de tomar al más hondo.',
      },
      {
        id: 'overhang',
        who: [{ type: 'curlFlat', side: 'S' }],
        align: onReceiver('S1', 2, 5),
        note: 'Se para por fuera de los tres para que nadie le gane el flat.',
      },
    ],
  },
  {
    id: 'cover-3-cloud-bunch',
    name: 'Cover 3 Cloud contra Bunch',
    coverages: ['cover-3-cloud'],
    when: 'bunch',
    title: 'CB por fuera y safety con colchón',
    explain: 'El CB ya está en el flat: se para por fuera del bunch. El safety que cubre su tercio se aleja y se abre.',
    rules: [
      {
        id: 'flat',
        who: [{ type: 'flat', side: 'S' }],
        align: onReceiver('S1', 2, 5),
        note: 'Se para por fuera de los tres para que nadie le gane el flat.',
      },
      {
        id: 'tercio',
        who: [{ type: 'deepThird', side: 'S' }],
        align: onReceiver('S1', 0, 13),
        note: 'Más colchón y más abierto: cubre el tercio que dejó el CB.',
      },
    ],
  },
  {
    id: 'cover-4-trips',
    name: 'Cover 4 contra Trips',
    coverages: ['cover-4'],
    when: 'trips',
    title: 'Poach del safety weak',
    explain: 'Del lado weak solo hay un receptor y lo tiene el CB: el safety weak queda libre para ayudar con el #3 vertical.',
    rules: [
      {
        id: 'poach',
        who: [{ type: 'deepQuarter', side: 'W', slot: 'inside' }],
        align: overBall(3, 11, 'W'),
        toward: { rec: 'S3', pull: 0.15 },
        help: { kind: 'poach', rec: ['S3'], text: 'Poach al #3' },
        note: 'Se acerca al centro. Si el #3 corre vertical, lo toma; si no, regresa a su cuarto.',
      },
    ],
  },
  {
    id: 'cover-6-trips',
    name: 'Cover 6 contra Trips',
    coverages: ['cover-6'],
    when: 'trips',
    title: 'Poach del safety weak',
    explain: 'El safety strong ya tiene al #2: el safety weak se acerca al centro para ayudar con el #3 vertical.',
    rules: [
      {
        id: 'poach',
        who: [{ type: 'deepHalf', side: 'W' }],
        align: overBall(4, 12, 'W'),
        toward: { rec: 'S3', pull: 0.1 },
        help: { kind: 'poach', rec: ['S3'], text: 'Poach al #3' },
        note: 'Se acerca al centro. Si el #3 corre vertical, lo toma; si no, regresa a su mitad.',
      },
    ],
  },
  {
    id: 'quarters-bunch',
    name: 'Cover 4 y 6 contra Bunch',
    coverages: ['cover-4', 'cover-6'],
    when: 'bunch',
    title: 'Quarters más hondos',
    explain: 'Con los tres apiñados cuesta ver quién sale vertical: los dos cuartos strong se alejan para leerlos.',
    rules: [
      {
        id: 'afuera',
        who: [{ type: 'deepQuarter', side: 'S', slot: 'outside' }],
        align: onReceiver('S1', 2, 10),
        note: 'Más colchón y por fuera. Toma al que salga vertical hacia afuera.',
      },
      {
        id: 'adentro',
        who: [{ type: 'deepQuarter', side: 'S', slot: 'inside' }],
        align: onReceiver('S2', -1, 12.5),
        note: 'Más hondo. Toma al que salga vertical por el centro.',
      },
    ],
  },
]

/** El ajuste de ese cover contra esa ofensiva, o por qué no hay. */
export function adjustmentFor(coverageId: string, shape: Shape): { adjustment?: Adjustment; reason?: string } {
  const kind = shapeKind(shape)
  if (!kind) return { reason: 'Solo hay ajuste con 3 receptores de un lado: Trips, Bunch, 3x1 o Empty.' }
  const adjustment = ADJUSTMENTS.find((a) => a.when === kind && a.coverages.includes(coverageId))
  if (adjustment) return { adjustment }
  const name = COVERAGES.find((c) => c.id === coverageId)?.name ?? 'Este cover'
  return { reason: `${name} no cambia contra Trips: cada quien sigue con su hombre.` }
}
