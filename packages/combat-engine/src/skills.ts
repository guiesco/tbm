import skillsJson from '@tbm/game-data/data/skills.json' with { type: 'json' };
import {
  DELIVERY_AOE_RADIUS,
  distance,
  inRange,
  rangeForDelivery,
} from './combat-ranges.js';
import { resolveHit } from './damage.js';
import { computeFinalStat } from './stats.js';
import type {
  CombatEvent,
  CombatState,
  CombatUnit,
  Delivery,
  Element,
  SkillDefinition,
  SkillTarget,
} from './types.js';

const SKILL_MAP = new Map<string, SkillDefinition>(
  (skillsJson.skills as SkillDefinition[]).map((s) => [s.id, s])
);

export function getSkillDef(id: string): SkillDefinition | undefined {
  return SKILL_MAP.get(id);
}

/** Resolve skill com overrides do unit (upgrades de ascensão). */
export function resolveSkillDef(
  unit: CombatUnit | undefined,
  id: string
): SkillDefinition | undefined {
  return unit?.skillOverrides?.[id] ?? SKILL_MAP.get(id);
}

/** Mods passivos de aura definidos em skills.json (fonte única para passivas). */
export function getAuraMods(skillId: string): NonNullable<SkillDefinition['auraMods']> {
  return SKILL_MAP.get(skillId)?.auraMods ?? [];
}

/** Aura mods efetivos (com overrides do unit quando presentes). */
export function getAuraModsForUnit(
  unit: CombatUnit | undefined,
  skillId: string
): NonNullable<SkillDefinition['auraMods']> {
  return resolveSkillDef(unit, skillId)?.auraMods ?? [];
}

export function getActiveSkills(unit: CombatUnit): SkillDefinition[] {
  const ids = unit.skillIds ?? [];
  const level = unit.level ?? 1;
  return ids
    .map((id) => resolveSkillDef(unit, id))
    .filter((s): s is SkillDefinition => {
      if (!s) return false;
      if (s.cooldownSec <= 0 && s.damageMultiplier <= 0 && !s.healMultiplier) return false;
      if (s.unlockLevel > level) return false;
      return s.cooldownSec > 0;
    })
    .sort((a, b) => b.damageMultiplier - a.damageMultiplier);
}

function living(units: CombatUnit[], team: 'player' | 'enemy') {
  return units.filter((u) => u.team === team && u.currentHp > 0);
}

function frontPlayer(players: CombatUnit[]): CombatUnit | undefined {
  return players.reduce((a, b) => (a.formationSlot <= b.formationSlot ? a : b));
}

function lowestHp(units: CombatUnit[]): CombatUnit | undefined {
  if (units.length === 0) return undefined;
  return units.reduce((a, b) => (a.currentHp <= b.currentHp ? a : b));
}

function nearest(from: CombatUnit, targets: CombatUnit[]): CombatUnit | undefined {
  if (targets.length === 0) return undefined;
  return targets.reduce((a, b) =>
    distance(from.x, from.y, a.x, a.y) <= distance(from.x, from.y, b.x, b.y) ? a : b
  );
}

function selectTargets(
  caster: CombatUnit,
  skill: SkillDefinition,
  units: CombatUnit[]
): CombatUnit[] {
  const enemies = living(units, caster.team === 'player' ? 'enemy' : 'player');
  const allies = living(units, caster.team);
  const skillRange = skill.range ?? rangeForDelivery(skill.delivery);

  switch (skill.target) {
    case 'self':
      return [caster];
    case 'front_enemy': {
      const t = caster.team === 'player' ? enemies[0] : frontPlayer(enemies);
      return t && inRange({ ...caster, attackRange: skillRange }, t) ? [t] : t ? [t] : [];
    }
    case 'lowest_hp_enemy': {
      const t = lowestHp(enemies);
      return t ? [t] : [];
    }
    case 'nearest_enemy': {
      const t = nearest(caster, enemies);
      return t ? [t] : [];
    }
    case 'front_player': {
      const t = frontPlayer(enemies);
      return t ? [t] : [];
    }
    case 'lowest_hp_player': {
      const t = lowestHp(allies);
      return t ? [t] : [];
    }
    case 'all_enemies':
      return enemies;
    case 'all_enemies_in_range':
      return enemies.filter((e) => inRange({ ...caster, attackRange: skillRange }, e));
    case 'all_players_in_range':
      return allies.filter((a) => inRange({ ...caster, attackRange: skillRange }, a));
    default:
      return [];
  }
}

function unitsInAoe(
  center: CombatUnit,
  units: CombatUnit[],
  team: 'player' | 'enemy',
  radius: number
): CombatUnit[] {
  return living(units, team).filter(
    (u) => distance(center.x, center.y, u.x, u.y) <= radius
  );
}

function applyDamageToUnit(
  units: CombatUnit[],
  targetId: string,
  amount: number
): CombatUnit[] {
  return units.map((u) =>
    u.id === targetId ? { ...u, currentHp: Math.max(0, u.currentHp - amount) } : u
  );
}

function healUnit(units: CombatUnit[], targetId: string, amount: number): CombatUnit[] {
  return units.map((u) => {
    if (u.id !== targetId) return u;
    const max = computeFinalStat(u.stats, 'maxHp');
    return { ...u, currentHp: Math.min(max, u.currentHp + amount) };
  });
}

function emitDamage(
  events: CombatEvent[],
  attacker: CombatUnit,
  target: CombatUnit,
  amount: number,
  delivery: Delivery,
  element: Element,
  skillId?: string,
  extra?: { crit?: boolean; blocked?: boolean; mitigated?: number }
): void {
  events.push({
    type: 'damage',
    attackerId: attacker.id,
    targetId: target.id,
    amount,
    delivery,
    element,
    skillId,
    ...extra,
  });
}

export function tickPendingTraps(
  state: CombatState,
  nowMs: number,
  rng: () => number
): { units: CombatUnit[]; events: CombatEvent[]; pendingTraps: CombatState['pendingTraps'] } {
  const events: CombatEvent[] = [...state.events];
  let units = [...state.units];
  const remaining: NonNullable<CombatState['pendingTraps']> = [];

  for (const trap of state.pendingTraps ?? []) {
    if (trap.triggersAt > nowMs) {
      remaining.push(trap);
      continue;
    }
    const owner = units.find((u) => u.id === trap.ownerId);
    if (!owner) continue;
    const trapSkill = resolveSkillDef(owner, trap.skillId);
    if (!trapSkill) continue;
    const targets = selectTargets(owner, trapSkill, units).length
      ? selectTargets(owner, trapSkill, units)
      : living(units, owner.team === 'player' ? 'enemy' : 'player').filter(
          (e) => distance(trap.x, trap.y, e.x, e.y) <= (DELIVERY_AOE_RADIUS.trap ?? 14)
        );
    for (const t of targets) {
      units = applyDamageToUnit(units, t.id, trap.damage);
      emitDamage(events, owner, t, trap.damage, trap.delivery, trap.element, trap.skillId);
    }
  }

  return { units, events, pendingTraps: remaining };
}

export function tryCastSkill(
  state: CombatState,
  caster: CombatUnit,
  skill: SkillDefinition,
  deltaMs: number,
  rng: () => number
): { cast: boolean; units: CombatUnit[]; events: CombatEvent[]; skillCooldowns: CombatState['skillCooldowns']; pendingTraps: CombatState['pendingTraps'] } {
  const skillCooldowns = { ...(state.skillCooldowns ?? {}) };
  const cds = { ...(skillCooldowns[caster.id] ?? {}) };
  const cd = (cds[skill.id] ?? 0) - deltaMs;
  if (cd > 0) {
    cds[skill.id] = cd;
    skillCooldowns[caster.id] = cds;
    return { cast: false, units: state.units, events: state.events, skillCooldowns, pendingTraps: state.pendingTraps };
  }

  if (skill.delivery === 'trap') {
    const targets = selectTargets(caster, skill, state.units);
    const anchor = targets[0] ?? living(state.units, caster.team === 'player' ? 'enemy' : 'player')[0];
    if (!anchor) {
      return { cast: false, units: state.units, events: state.events, skillCooldowns, pendingTraps: state.pendingTraps };
    }
    const ad = computeFinalStat(caster.stats, 'attackDamage') * skill.damageMultiplier;
    const pendingTraps = [...(state.pendingTraps ?? [])];
    pendingTraps.push({
      id: `trap_${caster.id}_${skill.id}_${state.tick}`,
      ownerId: caster.id,
      skillId: skill.id,
      x: anchor.x,
      y: anchor.y,
      triggersAt: (state.elapsedMs ?? 0) + (skill.trapDelayMs ?? 1200),
      damage: Math.floor(ad),
      element: skill.element,
      delivery: skill.delivery,
      target: skill.target,
    });
    cds[skill.id] = skill.cooldownSec * 1000;
    skillCooldowns[caster.id] = cds;
    const events: CombatEvent[] = [
      ...state.events,
      { type: 'skill_cast', casterId: caster.id, skillId: skill.id, delivery: skill.delivery, targets: [anchor.id] },
    ];
    return { cast: true, units: state.units, events, skillCooldowns, pendingTraps };
  }

  const targets = selectTargets(caster, skill, state.units);
  if (targets.length === 0 && skill.target !== 'self') {
    return { cast: false, units: state.units, events: state.events, skillCooldowns, pendingTraps: state.pendingTraps };
  }

  const skillRange = skill.range ?? rangeForDelivery(skill.delivery);
  const needsRange = skill.delivery !== 'aoe' || skill.target.includes('in_range');
  if (needsRange && skill.target !== 'all_enemies' && skill.target !== 'self') {
    const valid = targets.filter((t) => inRange({ ...caster, attackRange: skillRange }, t));
    if (valid.length === 0 && skill.healMultiplier) {
      /* heal may target ally without strict range */
    } else if (valid.length === 0 && skill.damageMultiplier > 0) {
      return { cast: false, units: state.units, events: state.events, skillCooldowns, pendingTraps: state.pendingTraps };
    }
  }

  let units = [...state.units];
  const events: CombatEvent[] = [...state.events];
  const hitTargets: string[] = [];
  const ad = computeFinalStat(caster.stats, 'attackDamage');

  if (skill.delivery === 'summon' && skill.summonHp) {
    const enemyTeam = caster.team === 'player' ? 'enemy' : 'player';
    const anchor = targets[0] ?? living(units, enemyTeam)[0];
    const summonId = `summon_${caster.id}_${state.tick}`;
    const summon: CombatUnit = {
      id: summonId,
      team: caster.team,
      stats: caster.stats,
      currentHp: skill.summonHp,
      formationSlot: caster.formationSlot,
      x: anchor ? anchor.x - (caster.team === 'player' ? 8 : -8) : caster.x + 10,
      y: caster.y,
      element: skill.element,
      delivery: 'melee',
      attackRange: rangeForDelivery('melee'),
      displayName: 'Summon',
      visualId: 'summon',
      level: 1,
      skillIds: [],
    };
    units.push(summon);
    if (anchor) {
      const dmg = Math.floor(ad * skill.damageMultiplier);
      units = applyDamageToUnit(units, anchor.id, dmg);
      emitDamage(events, caster, anchor, dmg, skill.delivery, skill.element, skill.id);
      hitTargets.push(anchor.id);
    }
  } else if (skill.healMultiplier && skill.healMultiplier > 0) {
    for (const t of targets) {
      const amount = Math.floor(computeFinalStat(t.stats, 'maxHp') * skill.healMultiplier);
      units = healUnit(units, t.id, amount);
      events.push({
        type: 'heal',
        targetId: t.id,
        amount,
        sourceId: caster.id,
        skillId: skill.id,
      });
      hitTargets.push(t.id);
    }
  } else if (skill.damageMultiplier > 0) {
    let dmgTargets: CombatUnit[] = targets;
    if (skill.target === 'all_enemies' || skill.delivery === 'aoe') {
      const radius = skill.aoeRadius ?? DELIVERY_AOE_RADIUS.aoe;
      const center = targets[0] ?? caster;
      dmgTargets = unitsInAoe(
        center,
        units,
        caster.team === 'player' ? 'enemy' : 'player',
        radius
      );
      if (dmgTargets.length === 0) dmgTargets = targets;
    }
    for (const t of dmgTargets) {
      const result = resolveHit(
        {
          attacker: caster,
          defender: t,
          baseDamage: ad * skill.damageMultiplier,
          element: skill.element,
          delivery: skill.delivery,
          stageLevel: state.stageLevel,
        },
        rng
      );
      if (result.missed) {
        events.push({ type: 'miss', attackerId: caster.id, targetId: t.id });
        continue;
      }
      units = applyDamageToUnit(units, t.id, result.damage);
      emitDamage(events, caster, t, result.damage, skill.delivery, skill.element, skill.id, {
        crit: result.crit,
        blocked: result.blocked,
        mitigated: result.mitigated,
      });
      hitTargets.push(t.id);
    }
  }

  cds[skill.id] = skill.cooldownSec * 1000;
  skillCooldowns[caster.id] = cds;
  events.push({
    type: 'skill_cast',
    casterId: caster.id,
    skillId: skill.id,
    delivery: skill.delivery,
    targets: hitTargets,
  });

  return { cast: true, units, events, skillCooldowns, pendingTraps: state.pendingTraps };
}
