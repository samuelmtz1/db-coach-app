import type { QuestionKind } from '../engine/quiz'

/**
 * Dos covers "se ven iguales" en pre-snap si ningún LB o DB cambia más de estas yardas: en el Quiz valen los dos.
 * Con 3 yardas, Cover 2 y Cover 6 ya se confundirían en la mayoría de las situaciones.
 */
export const SAME_LOOK_YARDS = 2

export const QUESTION_KINDS: { id: QuestionKind; name: string }[] = [
  { id: 'cover', name: '¿Qué cover es?' },
  { id: 'role', name: '¿Cuál es tu zona o tu hombre?' },
  { id: 'align', name: '¿Quién está mal alineado?' },
]
