import type { Delivery } from './types.js';

export const DELIVERY_RANGE: Record<Delivery, number> = {
  melee: 12,
  projectile: 55,
  aoe: 35,
  summon: 40,
  dot: 30,
  trap: 25,
};

export const DELIVERY_AOE_RADIUS: Record<Delivery, number> = {
  melee: 0,
  projectile: 0,
  aoe: 18,
  summon: 0,
  dot: 12,
  trap: 14,
};

export const DELIVERY_DAMAGE_MULT: Record<Delivery, number> = {
  melee: 1,
  projectile: 1,
  aoe: 0.85,
  summon: 0.7,
  dot: 0.6,
  trap: 0.9,
};

export function rangeForDelivery(delivery: Delivery, override?: number): number {
  return override ?? DELIVERY_RANGE[delivery];
}

export function distance(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = (by - ay) * 0.35;
  return Math.sqrt(dx * dx + dy * dy);
}

export function inRange(
  attacker: { x: number; y: number; attackRange: number },
  target: { x: number; y: number }
): boolean {
  return distance(attacker.x, attacker.y, target.x, target.y) <= attacker.attackRange;
}

export function formationY(slot: number): number {
  if (slot === 0) return 50;
  if (slot === 1) return 32;
  return 68;
}
