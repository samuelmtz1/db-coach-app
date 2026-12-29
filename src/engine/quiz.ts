import { clampPlayer } from './moves'
import type { DefenseSnapshot, Point, ResolvedDefender } from './types'

// Preguntas del Quiz. Salen del motor: cada respuesta correcta es lo que la app dibuja.

export type QuestionKind = 'cover' | 'role' | 'align'

/** Una situación que se puede preguntar. El motor no lee los datos: quien llama arma la lista. */
export interface QuizSituation {
  key: string
  /** Frente, formación, hash y lado: lo que comparten los covers que se pueden confundir. */
  look: string
  /** Lo que se contesta en "¿Qué cover es?". Varias variantes pueden compartir la misma respuesta. */
  coverId: string
  snap: () => DefenseSnapshot
}

export interface QuizConfig {
  kinds: QuestionKind[]
  count: number
  /** Dos covers se ven iguales en pre-snap si ningún LB o DB cambia más que esto. */
  sameLookYards: number
}

export interface Question {
  kind: QuestionKind
  /** `key` de la situación. */
  situation: string
  /** Covers o responsabilidades para elegir. Vacío cuando se contesta tocando a un defensor. */
  options: string[]
  /** Todas las respuestas que valen. */
  answers: string[]
  /** El DB por el que se pregunta, o el defensor mal alineado. */
  defenderId?: string
  /** Dónde se paró el defensor mal alineado. */
  to?: Point
}

const MISALIGNED_MIN = 4
const MISALIGNED_MAX = 7
/** Lo mismo que separa a dos defensores en el campo. */
const CLEAR = 2.2
const ROLE_OPTIONS = 4

/** Generador con semilla (mulberry32): la misma semilla da siempre la misma serie. */
function seeded(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const shuffle = <T>(list: T[]): T[] => {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return { next, shuffle }
}

const readable = (d: ResolvedDefender) => d.group !== 'DL'
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** La responsabilidad sin su explicación: "Blitz (no hay #3 strong)" regalaría la respuesta. */
export const roleAnswer = (d: ResolvedDefender) => d.roleLabel.replace(/ \(no hay .*\)$/, '')

/** ¿El grupo podría confundirlos con razón? Solo cuentan los LBs y los DBs. */
export function sameLook(a: DefenseSnapshot, b: DefenseSnapshot, yards: number): boolean {
  return a.defense.filter(readable).every((d) => {
    const other = b.defense.find((o) => o.id === d.id)
    return other !== undefined && gap(d.pre, other.pre) <= yards
  })
}

export function buildQuestions(pool: QuizSituation[], { kinds, count, sameLookYards }: QuizConfig, seed: number): Question[] {
  const random = seeded(seed)
  const covers = [...new Set(pool.map((s) => s.coverId))]
  const looks = new Map<string, QuizSituation[]>()
  for (const s of pool) looks.set(s.look, [...(looks.get(s.look) ?? []), s])
  const cache = new Map<string, DefenseSnapshot>()
  const snapOf = (s: QuizSituation) => {
    const snap = cache.get(s.key) ?? s.snap()
    cache.set(s.key, snap)
    return snap
  }

  const build: Record<QuestionKind, (s: QuizSituation) => Question | null> = {
    cover: (s) => {
      if (covers.length < 2) return null
      const alike = looks.get(s.look)!.filter((o) => o === s || sameLook(snapOf(s), snapOf(o), sameLookYards))
      return { kind: 'cover', situation: s.key, options: covers, answers: [...new Set(alike.map((o) => o.coverId))] }
    },

    role: (s) => {
      const defense = snapOf(s).defense
      const asked = random.shuffle(defense.filter((d) => d.group === 'DB'))[0]
      if (!asked) return null
      const answer = roleAnswer(asked)
      // Las otras opciones: primero lo que ese mismo DB haría en otro cover, luego lo de sus compañeros.
      const elsewhere = looks.get(s.look)!.flatMap((o) => snapOf(o).defense.filter((d) => d.id === asked.id).map(roleAnswer))
      const teammates = random.shuffle(defense.filter(readable).map(roleAnswer))
      const others = [...new Set([...random.shuffle(elsewhere), ...teammates])].filter((r) => r !== answer)
      const options = random.shuffle([answer, ...others.slice(0, ROLE_OPTIONS - 1)])
      if (options.length < 3) return null
      return { kind: 'role', situation: s.key, options, answers: [answer], defenderId: asked.id }
    },

    align: (s) => {
      const { defense, offense } = snapOf(s)
      for (const d of random.shuffle(defense.filter(readable))) {
        const taken = [...defense.filter((o) => o.id !== d.id).map((o) => o.pre), ...offense.map((p) => p.pos)]
        const inOtherCovers = looks.get(s.look)!.flatMap((o) => snapOf(o).defense.find((x) => x.id === d.id)?.pre ?? [])
        for (let i = 0; i < 24; i++) {
          const angle = random.next() * Math.PI * 2
          const r = MISALIGNED_MIN + random.next() * (MISALIGNED_MAX - MISALIGNED_MIN)
          const to = clampPlayer('defense', 'pre', { x: d.pre.x + Math.cos(angle) * r, y: d.pre.y + Math.sin(angle) * r })
          const wrong = gap(to, d.pre) >= MISALIGNED_MIN && inOtherCovers.every((p) => gap(to, p) > sameLookYards)
          if (wrong && taken.every((p) => gap(to, p) >= CLEAR)) {
            return { kind: 'align', situation: s.key, options: [], answers: [d.id], defenderId: d.id, to }
          }
        }
      }
      return null
    },
  }

  // Cada situación se usa una sola vez, aunque cambie el tipo de pregunta: ya se vio la respuesta.
  const questions: Question[] = []
  const pending = random.shuffle(pool)
  while (questions.length < count && pending.length > 0) {
    const s = pending.pop()!
    const turn = questions.length % kinds.length
    const order = [...kinds.slice(turn), ...kinds.slice(0, turn)]
    for (const kind of order) {
      const q = build[kind](s)
      if (!q) continue
      questions.push(q)
      break
    }
  }
  return questions
}
