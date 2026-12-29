import type { DefenseSnapshot, ResolvedDefender, ZoneType } from '../engine/types'

// Ficha del DB: lo que se le dice a un jugador según su responsabilidad, sin importar su puesto ni el cover.

export interface Card {
  /** Ojos: qué mira antes y después del snap. */
  eyes: string
  leverage: string
  /** De quién espera ayuda, y dónde. */
  help: string
  /** Error común. */
  mistake: string
}

type CardId = Exclude<ZoneType, 'deepThird' | 'deepQuarter'>
  | 'deepThirdSide' | 'deepThirdMiddle' | 'quarterOutside' | 'quarterInside'
  | 'manWithHelp' | 'manAlone' | 'manOnBack' | 'rush' | 'blitz'

export const CARDS: Record<CardId, Card> = {
  deepThirdSide: {
    eyes: 'Al QB, viendo de reojo al #1. Busca la segunda ruta que entre a tu tercio.',
    leverage: 'Por fuera y siempre más hondo que el receptor más hondo.',
    help: 'Adentro tienes al del tercio de en medio. Por abajo, al del flat.',
    mistake: 'Bajar por la ruta corta y dejar que otra le gane por atrás.',
  },
  deepThirdMiddle: {
    eyes: 'Al QB y a los dos slots: el que corra por el centro es tuyo.',
    leverage: 'En el centro del campo, más hondo que todos.',
    help: 'Los dos tercios de afuera cubren las bandas. Tú cierras el centro.',
    mistake: 'Cargarse a un lado por la mirada del QB y abrir la otra seam.',
  },
  deepMiddle: {
    eyes: 'Al QB. Sus hombros te dicen a qué lado romper.',
    leverage: 'En el centro del campo, más hondo que todos.',
    help: 'Nadie detrás de ti. Los demás juegan man y cuentan contigo por adentro.',
    mistake: 'Romper antes de que salga el balón y dejar abierto el centro.',
  },
  deepHalf: {
    eyes: 'Del #2 al #1: si el #2 corre vertical, ábrete entre los dos.',
    leverage: 'Por dentro del #1 y más hondo que los dos receptores de tu lado.',
    help: 'El del flat frena al #1 abajo. En el centro ayuda el del hole.',
    mistake: 'Pegarse al hash y llegar tarde a la fade o a la corner.',
  },
  quarterOutside: {
    eyes: 'Al #1. Si corre vertical, es tuyo de principio a fin.',
    leverage: 'Por fuera y con colchón: que nada te rebase.',
    help: 'Adentro tienes al safety de tu lado. El flat no es tuyo.',
    mistake: 'Frenarse con una ruta corta del #1 y perder al que viene hondo.',
  },
  quarterInside: {
    eyes: 'Al #2. Si corre vertical, es tuyo. Si no, ayuda por dentro del #1.',
    leverage: 'Por dentro del #2, sin perderlo de vista.',
    help: 'Afuera tienes al CB. Al centro, al otro safety.',
    mistake: 'Ver al QB en lugar del #2 y reaccionar tarde a la vertical.',
  },
  flat: {
    eyes: 'Del #1 al #2: frena al #1 y luego busca al que salga al flat.',
    leverage: 'Por fuera: obliga al #1 a soltarse hacia adentro.',
    help: 'Detrás tienes a quien cubre lo hondo de tu lado.',
    mistake: 'Perseguir al #1 hasta lo hondo y dejar solo el flat.',
  },
  curlFlat: {
    eyes: 'Al #2. Si sale al flat, ve con él. Si no, llega primero al curl del #1.',
    leverage: 'Por fuera del #2, cerrando el pase a la banda.',
    help: 'Detrás tienes a quien cubre lo hondo. Adentro, al del hook.',
    mistake: 'Correr al flat desde el inicio y abrir el curl a su espalda.',
  },
  hookCurl: {
    eyes: 'Al #3 o al back, y luego al QB. Busca a quien cruce por tu zona.',
    leverage: 'Por dentro del curl, tapando el carril del pase.',
    help: 'Afuera tienes al del flat. Detrás, a los profundos.',
    mistake: 'Quedarse viendo al QB sin buscar quién entra por la espalda.',
  },
  hole: {
    eyes: 'Al QB y a los cruces: la primera ruta que pase por el centro es tuya.',
    leverage: 'En el centro, debajo de los profundos.',
    help: 'Detrás tienes a los profundos. A los lados, a tus compañeros de abajo.',
    mistake: 'Morder el play action y dejar vacío el centro.',
  },
  manWithHelp: {
    eyes: 'A la cadera de tu hombre, no al QB. Voltea solo cuando él voltee.',
    leverage: 'Por fuera: mándalo hacia adentro, donde está tu ayuda.',
    help: 'El FS está en el centro profundo. Hacia afuera estás solo.',
    mistake: 'Dejarse ganar hacia la banda, donde no hay nadie.',
  },
  manAlone: {
    eyes: 'A la cadera de tu hombre, no al QB. Voltea solo cuando él voltee.',
    leverage: 'Por dentro: quítale la ruta rápida al centro.',
    help: 'Nadie detrás de ti. Tu ayuda es que el rush llega rápido.',
    mistake: 'Voltear a ver al QB y perder un paso.',
  },
  manOnBack: {
    eyes: 'Al back desde el snap: si sale a ruta, ve con él.',
    leverage: 'Entre el back y la banda hacia donde salga.',
    help: 'Adentro tienes a la línea y a los demás linebackers.',
    mistake: 'Perseguir la finta de carrera y soltar al back en el pase.',
  },
  rush: {
    eyes: 'Al balón: sal con su movimiento, no con la voz del QB.',
    leverage: 'Dentro de tu carril, para que el QB no escape por ahí.',
    help: 'Cada rusher tiene su carril. Juntos cierran el espacio del QB.',
    mistake: 'Pasarse de hondo del QB y abrirle la salida.',
  },
  blitz: {
    eyes: 'Al balón antes del snap y al QB después.',
    leverage: 'Por el camino más corto a tu carril, sin rodeos.',
    help: 'Nadie cubre el lugar que dejas: hay que llegar.',
    mistake: 'Anunciar el blitz antes del snap o salir tarde.',
  },
}

/** La ficha de lo que ese defensor hace en esa jugada. */
export function cardFor(d: ResolvedDefender, snap: Pick<DefenseSnapshot, 'defense' | 'offense'>): Card {
  if (d.kind === 'rush' || d.kind === 'blitz') return CARDS[d.kind]
  if (d.kind === 'man') {
    if (snap.offense.find((p) => p.id === d.manTargetId)?.backfield) return CARDS.manOnBack
    return snap.defense.some((x) => x.zone?.type === 'deepMiddle') ? CARDS.manWithHelp : CARDS.manAlone
  }
  const { type, side, slot } = d.zone!
  if (type === 'deepThird') return side === 'M' ? CARDS.deepThirdMiddle : CARDS.deepThirdSide
  if (type === 'deepQuarter') return slot === 'inside' ? CARDS.quarterInside : CARDS.quarterOutside
  return CARDS[type]
}
