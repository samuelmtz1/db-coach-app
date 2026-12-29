import { detectStrength } from './strength'
import type {
  Adjustment,
  AdjustmentRule,
  Assignment,
  ReceiverRef,
  ResolvedOffense,
  Role,
  RoleSelector,
  Shape,
  ShapeKind,
} from './types'

// Ajustes contra Trips y Bunch: reconocer cómo se alineó la ofensiva y cambiar solo a quien le toca.

/** Tres receptores en menos de estas yardas a lo ancho son un bunch. */
const BUNCH_WIDTH = 5

export function classifyShape(offense: ResolvedOffense[], ball: number): Shape {
  const { strength, receivers } = detectStrength(offense, ball)
  const strong = receivers[strength]
  const weak = receivers[strength === 'R' ? 'L' : 'R']
  return {
    strong: strong.length,
    weak: weak.length,
    backs: offense.filter((p) => p.eligible && p.backfield).length,
    bunch: strong.some((p, i) => strong[i + 2] && Math.abs(p.pos.x - strong[i + 2].pos.x) <= BUNCH_WIDTH),
  }
}

/** Contra qué ajuste cuenta. Con menos de 3 receptores de un lado no hay ninguno. */
export function shapeKind(shape: Shape): ShapeKind | null {
  if (shape.strong < 3) return null
  return shape.bunch ? 'bunch' : 'trips'
}

function plays(role: Role, who: RoleSelector, manRef: (role: Role & { kind: 'man' }) => ReceiverRef | undefined): boolean {
  if ('man' in who) return role.kind === 'man' && manRef(role) === who.man
  return role.kind === 'zone' && role.zone.type === who.type && role.zone.side === who.side && role.zone.slot === who.slot
}

/** Cambia las asignaciones de los defensores que nombra el ajuste. `applied` dice qué regla le tocó a cada uno. */
export function applyAdjustment(
  assignments: Record<string, Assignment>,
  adjustment: Adjustment | undefined,
  manRef: (role: Role & { kind: 'man' }) => ReceiverRef | undefined,
): { assignments: Record<string, Assignment>; applied: Record<string, AdjustmentRule> } {
  const next = { ...assignments }
  const applied: Record<string, AdjustmentRule> = {}
  for (const rule of adjustment?.rules ?? []) {
    const id = rule.who.flatMap((who) => Object.keys(assignments).find((k) => plays(assignments[k].role, who, manRef)) ?? [])[0]
    if (!id) continue
    applied[id] = rule
    const a = assignments[id]
    next[id] = {
      ...a,
      align: rule.align ?? a.align,
      role: rule.toward && a.role.kind === 'zone' ? { ...a.role, zone: { ...a.role.zone, toward: rule.toward } } : a.role,
    }
  }
  return { assignments: next, applied }
}
