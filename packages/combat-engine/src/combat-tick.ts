import {
  DELIVERY_AOE_RADIUS,
  distance,
  formationY,
  inRange,
  rangeForDelivery,
} from './combat-ranges.js';
import { resolveHit } from './damage.js';
import { getActiveSkills, tickPendingTraps, tryCastSkill } from './skills.js';
import { computeFinalStat } from './stats.js';
import type {
  CombatEvent,
  CombatState,
  CombatUnit,
  Delivery,
  Element,
  StatModifier,
} from './types.js';

export const TICK_MS = 50;

function simpleRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function living(units: CombatUnit[], team: 'player' | 'enemy') {
  return units.filter((u) => u.team === team && u.currentHp > 0);
}

function lowestHpEnemy(enemies: CombatUnit[]): CombatUnit | undefined {
  if (enemies.length === 0) return undefined;
  return enemies.reduce((a, b) => (a.currentHp <= b.currentHp ? a : b));
}

function frontPlayer(players: CombatUnit[]): CombatUnit | undefined {
  if (players.length === 0) return undefined;
  return players.reduce((a, b) => (a.formationSlot <= b.formationSlot ? a : b));
}

function nearestEnemy(from: CombatUnit, enemies: CombatUnit[]): CombatUnit | undefined {
  if (enemies.length === 0) return undefined;
  return enemies.reduce((a, b) =>
    distance(from.x, from.y, a.x, a.y) <= distance(from.x, from.y, b.x, b.y) ? a : b
  );
}

function getMoveSpeed(unit: CombatUnit): number {
  return unit.moveSpeed ?? (unit.team === 'player' ? 16 : 14);
}

function moveToward(unit: CombatUnit, target: CombatUnit, deltaMs: number): CombatUnit {
  const speed = getMoveSpeed(unit);
  const dist = distance(unit.x, unit.y, target.x, target.y);
  if (dist <= unit.attackRange) return unit;
  const step = (speed * deltaMs) / 1000;
  const ratio = Math.min(step / dist, 1);
  const nx = unit.x + (target.x - unit.x) * ratio;
  return { ...unit, x: Math.max(2, Math.min(98, nx)) };
}

function applyDamage(
  units: CombatUnit[],
  defenderId: string,
  dmg: number
): CombatUnit[] {
  return units.map((u) =>
    u.id === defenderId ? { ...u, currentHp: Math.max(0, u.currentHp - dmg) } : u
  );
}

function pickMoveTarget(
  unit: CombatUnit,
  units: CombatUnit[]
): CombatUnit | undefined {
  const enemies = living(units, unit.team === 'player' ? 'enemy' : 'player');
  if (enemies.length === 0) return undefined;
  const inR = enemies.filter((e) => inRange(unit, e));
  if (inR.length > 0) return nearestEnemy(unit, inR);
  if (unit.team === 'player') return lowestHpEnemy(enemies) ?? nearestEnemy(unit, enemies);
  return frontPlayer(enemies) ?? nearestEnemy(unit, enemies);
}

function pickAttackTarget(unit: CombatUnit, units: CombatUnit[]): CombatUnit | undefined {
  const enemies = living(units, unit.team === 'player' ? 'enemy' : 'player');
  if (enemies.length === 0) return undefined;
  const inR = enemies.filter((e) => inRange(unit, e));
  if (unit.delivery === 'aoe') {
    return inR[0] ?? nearestEnemy(unit, enemies);
  }
  if (unit.team === 'player') {
    const t = lowestHpEnemy(inR.length ? inR : enemies);
    return t && inRange(unit, t) ? t : inR[0];
  }
  const front = frontPlayer(inR.length ? inR : enemies);
  return front && inRange(unit, front) ? front : inR[0];
}

function aoeTargets(
  attacker: CombatUnit,
  primary: CombatUnit,
  units: CombatUnit[]
): CombatUnit[] {
  const team = attacker.team === 'player' ? 'enemy' : 'player';
  const radius = DELIVERY_AOE_RADIUS.aoe;
  return living(units, team).filter(
    (u) => distance(primary.x, primary.y, u.x, u.y) <= radius
  );
}

function performBasicAttack(
  state: CombatState,
  attacker: CombatUnit,
  units: CombatUnit[],
  rng: () => number
): { units: CombatUnit[]; events: CombatEvent[] } {
  const events: CombatEvent[] = [];
  const target = pickAttackTarget(attacker, units);
  if (!target || !inRange(attacker, target)) {
    return { units, events };
  }

  const ad = computeFinalStat(attacker.stats, 'attackDamage');
  let targets: CombatUnit[] = [target];

  if (attacker.delivery === 'aoe') {
    targets = aoeTargets(attacker, target, units);
    if (targets.length === 0) targets = [target];
  }

  let nextUnits = units;
  for (const t of targets) {
    const result = resolveHit(
      {
        attacker,
        defender: t,
        baseDamage: ad,
        element: attacker.element,
        delivery: attacker.delivery,
        stageLevel: state.stageLevel,
      },
      rng
    );
    if (result.missed) {
      events.push({ type: 'miss', attackerId: attacker.id, targetId: t.id });
      continue;
    }
    nextUnits = applyDamage(nextUnits, t.id, result.damage);
    events.push({
      type: 'damage',
      attackerId: attacker.id,
      targetId: t.id,
      amount: result.damage,
      delivery: attacker.delivery,
      element: attacker.element,
      crit: result.crit,
      blocked: result.blocked,
      mitigated: result.mitigated,
    });
  }
  return { units: nextUnits, events };
}

function processUnit(
  state: CombatState,
  unitId: string,
  deltaMs: number,
  rng: () => number
): CombatState {
  let units = [...state.units];
  let events = [...state.events];
  let skillCooldowns = { ...(state.skillCooldowns ?? {}) };
  let pendingTraps = state.pendingTraps;
  const playerCooldowns = { ...(state.playerCooldowns ?? {}) };
  const enemyCooldowns = { ...(state.enemyCooldowns ?? {}) };

  const idx = units.findIndex((u) => u.id === unitId);
  if (idx < 0) return state;
  let unit = units[idx];
  if (unit.currentHp <= 0) return state;

  const moveTarget = pickMoveTarget(unit, units);
  if (moveTarget && !inRange(unit, moveTarget)) {
    unit = moveToward(unit, moveTarget, deltaMs);
    units[idx] = unit;
  }

  const subState: CombatState = { ...state, units, events, skillCooldowns, pendingTraps };
  const skills = getActiveSkills(unit);
  let skillFired = false;
  for (const skill of skills) {
    const result = tryCastSkill(subState, unit, skill, deltaMs, rng);
    if (result.cast) {
      units = result.units;
      events = result.events;
      skillCooldowns = result.skillCooldowns ?? skillCooldowns;
      pendingTraps = result.pendingTraps;
      unit = units.find((u) => u.id === unitId) ?? unit;
      skillFired = true;
      break;
    }
    skillCooldowns = result.skillCooldowns ?? skillCooldowns;
  }

  if (skillFired) {
    return {
      ...state,
      units,
      events,
      skillCooldowns,
      pendingTraps,
      playerCooldowns,
      enemyCooldowns,
    };
  }

  const speed = Math.max(0.1, computeFinalStat(unit.stats, 'attackSpeed'));
  const interval = 1000 / speed;
  const cdMap = unit.team === 'player' ? playerCooldowns : enemyCooldowns;
  const cd = (cdMap[unit.id] ?? 0) - deltaMs;
  if (cd > 0) {
    cdMap[unit.id] = cd;
    units[idx] = unit;
    return {
      ...state,
      units,
      events,
      skillCooldowns,
      pendingTraps,
      playerCooldowns,
      enemyCooldowns,
    };
  }

  const attackResult = performBasicAttack(
    { ...state, units },
    unit,
    units,
    rng
  );
  units = attackResult.units;
  events.push(...attackResult.events);
  cdMap[unit.id] = interval;

  return {
    ...state,
    units,
    events,
    skillCooldowns,
    pendingTraps,
    playerCooldowns,
    enemyCooldowns,
  };
}

export function tickCombat(state: CombatState, deltaMs: number): CombatState {
  const ticks = Math.floor(deltaMs / TICK_MS);
  if (ticks <= 0) return state;
  return tickCombatRound({ ...state, events: [] }, deltaMs);
}

export function tickCombatRound(
  state: CombatState,
  deltaMs: number,
  _options?: { playerElement?: Element; enemyElement?: Element }
): CombatState {
  if (deltaMs <= 0) return state;

  const rng = simpleRng(state.rngSeed + state.tick);
  const elapsedMs = (state.elapsedMs ?? 0) + deltaMs;

  let next: CombatState = {
    ...state,
    events: [],
    elapsedMs,
  };

  const trapResult = tickPendingTraps(
    { ...next, events: [] },
    elapsedMs,
    rng
  );
  next = {
    ...next,
    units: trapResult.units,
    events: trapResult.events,
    pendingTraps: trapResult.pendingTraps,
  };

  const players = living(next.units, 'player');
  const enemies = living(next.units, 'enemy');
  if (players.length === 0 || enemies.length === 0) {
    return {
      ...next,
      tick: next.tick + Math.floor(deltaMs / TICK_MS),
    };
  }

  const order = [
    ...players.map((p) => p.id),
    ...enemies.map((e) => e.id),
  ];

  for (const id of order) {
    next = processUnit(next, id, deltaMs, rng);
  }

  return {
    ...next,
    tick: next.tick + Math.floor(deltaMs / TICK_MS),
  };
}

export function createUnit(
  id: string,
  team: 'player' | 'enemy',
  baseHp: number,
  baseAtk: number,
  extraMods: StatModifier[] = [],
  opts?: Partial<CombatUnit>
): CombatUnit {
  const slot = opts?.formationSlot ?? 0;
  const delivery = (opts?.delivery ?? 'melee') as Delivery;
  return {
    id,
    team,
    formationSlot: slot,
    position: slot,
    x: opts?.x ?? (team === 'player' ? 12 : 88),
    y: opts?.y ?? formationY(slot),
    currentHp: baseHp,
    element: opts?.element ?? 'physical',
    delivery,
    attackRange: opts?.attackRange ?? rangeForDelivery(delivery),
    displayName: opts?.displayName ?? id,
    visualId: opts?.visualId ?? id,
    speciesId: opts?.speciesId,
    enemyArchetypeId: opts?.enemyArchetypeId,
    level: opts?.level,
    skillIds: opts?.skillIds ?? [],
    skillOverrides: opts?.skillOverrides,
    isBoss: opts?.isBoss,
    moveSpeed: opts?.moveSpeed,
    stats: {
      modifiers: [
        { stat: 'maxHp', modType: 'flat', value: baseHp, source: 'base' },
        { stat: 'attackDamage', modType: 'flat', value: baseAtk, source: 'base' },
        { stat: 'attackSpeed', modType: 'flat', value: 1, source: 'base' },
        ...extraMods,
      ],
    },
  };
}
