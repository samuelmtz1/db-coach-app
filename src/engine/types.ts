// Tipos compartidos del motor. Todo se mide en yardas.
// x: desde el sideline izquierdo (0) hasta el derecho (53.3), visto con la ofensiva abajo.
// y: desde la LOS (0). Positivo = hacia la defensa (arriba en pantalla), negativo = backfield ofensivo.

export type Side = 'L' | 'R'
/** Lado relativo a la strength de la ofensiva. */
export type RelSide = 'S' | 'W'
export type Hash = 'L' | 'M' | 'R'
export type Phase = 'pre' | 'post'

export interface Point {
  x: number
  y: number
}

// ---------- Ofensiva ----------

export type OffXRef =
  /** Relativo al balón (dx positivo = derecha). Para OL, QB, RB y TE. */
  | { from: 'ball'; dx: number }
  /** A `d` yardas del sideline. Para receptores abiertos. */
  | { from: 'sideline'; side: Side; d: number }
  /**
   * Entre el receptor `outside` y el tackle de ese lado. Para slots.
   * `at` = fracción del camino desde el receptor hacia el tackle (0.5 si falta).
   */
  | { from: 'slot'; side: Side; outside: string; at?: number }

export interface OffensivePlayer {
  id: string
  label: string
  x: OffXRef
  y: number
  /** Receptor elegible que cuenta para strength y numeración. */
  eligible: boolean
  /** QB/RB en el backfield: no se numeran. */
  backfield?: boolean
  /** Línea ofensiva: se dibuja más chica y sin etiqueta. */
  lineman?: boolean
}

export interface Formation {
  id: string
  name: string
  available: boolean
  /** Igual de los dos lados: no se voltea. */
  symmetric?: boolean
  players: OffensivePlayer[]
}

// ---------- Defensa ----------

export type Group = 'DL' | 'LB' | 'DB'

/**
 * Receptor por lado y número de afuera hacia adentro: S1 = #1 del lado strong.
 * S4 y S5 solo aparecen en el whiteboard, cuando el coach junta receptores de un lado.
 * RB = corredor (o el primer back elegible); FB = el segundo back elegible (I-Form);
 * B3 = un tercer back, que solo aparece en el whiteboard.
 */
export type ReceiverRef = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'W1' | 'W2' | 'W3' | 'RB' | 'FB' | 'B3'

export type AlignRule =
  /** Técnica de DL/LB relativa a la OL (0 = cabeza del centro, 5 = hombro externo del tackle...). */
  | { ref: 'tech'; tech: number; side: RelSide; depth: number }
  /** Sobre un receptor. leverage > 0 = por fuera, < 0 = por dentro (yardas). */
  | { ref: 'receiver'; rec: ReceiverRef; leverage: number; depth: number }
  /** Apex: a medio camino entre el #2 (o #1) y el último hombre de la línea. */
  | { ref: 'apex'; side: RelSide; depth: number }
  /** Relativo al balón. dx positivo = hacia `side` (o derecha si no hay side). */
  | { ref: 'ball'; dx: number; side?: RelSide; depth: number }
  /** Relativo al hash de ese lado. dx positivo = hacia el sideline. */
  | { ref: 'hash'; side: RelSide; dx: number; depth: number }

export interface FrontPlayer {
  id: string
  /** Clave en data/positions.ts (CB, FS, MIKE...). */
  pos: string
  group: Group
  /** Alineación base del frente. Un cover puede sobrescribirla. */
  align: AlignRule
}

export interface Front {
  id: string
  name: string
  /** DL-LB-DB */
  personnel: string
  available: boolean
  players: FrontPlayer[]
}

export type ZoneType =
  | 'deepMiddle'
  | 'deepThird'
  | 'deepHalf'
  | 'deepQuarter'
  | 'flat'
  | 'curlFlat'
  | 'hookCurl'
  | 'hole'

/** Familia = color en el diagrama. */
export type ZoneFamily = 'deep' | 'hook' | 'flat'

export interface ZoneSpec {
  type: ZoneType
  side: RelSide | 'M'
  /** Solo para deepQuarter: cuarto de afuera o de adentro. */
  slot?: 'outside' | 'inside'
  /** La zona se recorre hacia un receptor: `pull` va de 0 (nada) a 1 (hasta él). */
  toward?: { rec: ReceiverRef; pull: number }
}

export type Role =
  | { kind: 'zone'; zone: ZoneSpec }
  /** Si `target` no existe en la formación, prueba `fallback` en orden; si ninguno existe, juega `spare` o hace blitz. */
  | { kind: 'man'; target: ReceiverRef; fallback?: ReceiverRef[]; spare?: ZoneSpec }
  | { kind: 'rush' }
  | { kind: 'blitz' }

export interface Assignment {
  role: Role
  /** Si falta, se usa la alineación base del frente. */
  align?: AlignRule
  /** LB que toma un rol de DB (frentes con 3 DBs). */
  hybrid?: boolean
}

export interface Coverage {
  id: string
  name: string
  /** Covers que se enseñan con un mismo nombre (Cover 3) y en qué se distingue este (Sky). */
  family?: string
  variant?: string
  /** Descripción corta en español. */
  summary: string
  available: boolean
}

// ---------- Ajustes ----------

/** Cómo se ve la ofensiva por posiciones, sin importar de qué plantilla salió. */
export interface Shape {
  /** Receptores del lado strong y del weak, sin contar backs. */
  strong: number
  weak: number
  backs: number
  /** Tres receptores strong apiñados. */
  bunch: boolean
}
export type ShapeKind = 'trips' | 'bunch'

/** Busca al defensor por lo que le toca hacer, no por su puesto: así una regla sirve para los 6 frentes. */
export type RoleSelector = Pick<ZoneSpec, 'type' | 'side' | 'slot'> | { man: ReceiverRef }

/** Ayuda que se dibuja como línea. No cambia la zona de nadie. */
export interface Help {
  kind: 'carry' | 'poach' | 'inOut'
  rec: ReceiverRef[]
  text: string
}

export interface AdjustmentRule {
  id: string
  /** El primero que exista en ese frente. */
  who: RoleSelector[]
  align?: AlignRule
  toward?: ZoneSpec['toward']
  help?: Help
  /** Qué cambia para él, en una frase. */
  note: string
}

export interface Adjustment {
  id: string
  /** Contra qué es, para listarlo: "Cover 2 contra Trips". */
  name: string
  coverages: string[]
  when: ShapeKind
  title: string
  /** La línea que lo explica. */
  explain: string
  rules: AdjustmentRule[]
}

/** Jugadores puestos a mano: id → punto. */
export type Overrides = Record<string, Point>

/** Lo que movió el coach en cada momento. Ofensiva y defensa no repiten ids. */
export interface Moves {
  pre?: Overrides
  post?: Overrides
}

/** frente → cover → id del jugador del frente → asignación */
export type AssignmentMatrix = Record<string, Record<string, Record<string, Assignment>>>

// ---------- Resultado del motor ----------

export interface ResolvedOffense {
  id: string
  label: string
  pos: Point
  /** Dónde está después del snap, si lo movieron. */
  post?: Point
  eligible: boolean
  backfield: boolean
  lineman: boolean
}

export interface ResolvedZone extends Pick<ZoneSpec, 'type' | 'side' | 'slot'> {
  id: string
  family: ZoneFamily
  label: string
  center: Point
  rx: number
  ry: number
  drop: Point
}

export type RoleKind = Role['kind']

export interface ResolvedDefender {
  id: string
  pos: string
  group: Group
  /** Alineación pre-snap (con el override, si lo movieron a mano). */
  pre: Point
  /** Alineación que da la regla, sin override. */
  auto: Point
  moved: boolean
  /** A dónde lo manda su responsabilidad: el drop de su zona o hacia donde presiona. */
  post: Point
  /** Dónde se dibuja después del snap: en su lugar, o donde lo pusieron a mano. */
  spot: Point
  movedPost: boolean
  /** Su zona se quedó sola porque lo movieron fuera de ella. */
  window: boolean
  kind: RoleKind
  roleLabel: string
  /** Regla de alineación en palabras: "Apex strong", "Sobre el #1 weak, 1 yd por fuera"... */
  alignLabel: string
  zone?: ResolvedZone
  /** id del jugador ofensivo cubierto en man. */
  manTargetId?: string
  hybrid: boolean
  /** Qué le cambió el ajuste, si le cambió algo. */
  note?: string
  /** Su ayuda, con los ids de los jugadores a los que va. */
  help?: { kind: Help['kind']; text: string; to: string[] }
}

export interface DefenseSnapshot {
  ball: Point
  strength: Side
  strengthReason: string
  offense: ResolvedOffense[]
  defense: ResolvedDefender[]
  /** El ajuste aplicado, si se pidió y existe para esta formación. */
  adjustment?: Adjustment
}

/** Un defensor con la respuesta oculta: solo su puesto y dónde se para. */
export type HiddenDefender = Pick<ResolvedDefender, 'id' | 'pos' | 'group' | 'pre' | 'auto' | 'moved'>

export interface HiddenSnapshot extends Omit<DefenseSnapshot, 'defense' | 'adjustment'> {
  defense: HiddenDefender[]
}
