import { DELIVERY_DAMAGE_MULT } from './combat-ranges.js';
import { computeFinalStat } from './stats.js';
import type { Element, HitContext } from './types.js';

function roll(rng: () => number): number {
  return rng();
}

function getResistance(ctx: HitContext): number {
  const block = ctx.defender.stats;
  const all = computeFinalStat(block, 'allElementalResistance');
  switch (ctx.element) {
    case 'fire':
      return computeFinalStat(block, 'fireResistance') + all;
    case 'cold':
      return computeFinalStat(block, 'coldResistance') + all;
    case 'lightning':
      return computeFinalStat(block, 'lightningResistance') + all;
    case 'chaos':
      return computeFinalStat(block, 'chaosResistance') + all;
    default:
      return all;
  }
}

function applyArmor(damage: number, armor: number, stageLevel: number): number {
  const threshold = 14 * stageLevel + 12;
  const reduction =
    (armor * armor) / (armor * armor + threshold * (armor + 0.4 * damage));
  const capped = Math.min(reduction, 0.75);
  return damage * (1 - capped);
}

export function resolveHit(
  ctx: HitContext,
  rng: () => number = Math.random
): { damage: number; crit: boolean; blocked: boolean; missed: boolean; mitigated: number } {
  let damage = ctx.baseDamage * (DELIVERY_DAMAGE_MULT[ctx.delivery] ?? 1);
  let crit = false;
  let blocked = false;

  const critChance = computeFinalStat(ctx.attacker.stats, 'critChance');
  const critDamage = computeFinalStat(ctx.attacker.stats, 'critDamage');
  if (roll(rng) < critChance) {
    crit = true;
    damage *= critDamage > 0 ? critDamage : 1.5;
  }

  const afterCrit = damage;

  const dodge = computeFinalStat(ctx.defender.stats, 'dodgeChance');
  if (ctx.element === 'physical' && roll(rng) < dodge) {
    return { damage: 0, crit: false, blocked: false, missed: true, mitigated: 0 };
  }

  const blockChance = computeFinalStat(ctx.defender.stats, 'blockChance');
  if (ctx.element === 'physical' && roll(rng) < blockChance) {
    blocked = true;
    damage *= 0.5;
  }

  if (ctx.element !== 'physical' && ctx.element !== 'nature') {
    const effRes = getResistance(ctx);
    if (effRes < 0) {
      damage *= 1 + Math.abs(effRes) / 100;
    } else {
      damage *= 1 - effRes / 100;
    }
  } else if (ctx.element === 'physical') {
    const armor = computeFinalStat(ctx.defender.stats, 'armor');
    damage = applyArmor(damage, armor, ctx.stageLevel);
  }

  const dr = computeFinalStat(ctx.defender.stats, 'damageReduction');
  damage *= 1 - Math.min(Math.max(dr, 0), 0.95);

  const absorb = computeFinalStat(ctx.defender.stats, 'damageAbsorption');
  damage -= absorb;

  const final = Math.max(1, Math.floor(damage));
  const mitigated = Math.max(0, Math.floor(afterCrit) - final);

  return {
    damage: final,
    crit,
    blocked,
    missed: false,
    mitigated,
  };
}

export function estimateDps(
  attackDamage: number,
  attackSpeed: number,
  critChance: number,
  critDamage: number
): number {
  return attackSpeed * attackDamage * (1 + critChance * (critDamage - 1));
}
