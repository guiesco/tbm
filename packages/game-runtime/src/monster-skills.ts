import { getSkillDef, type SkillDefinition } from '@tbm/combat-engine';
import skillUpgradeConfigJson from '@tbm/game-data/data/skill-upgrade-config.json' with { type: 'json' };
import { speciesData } from './data.js';
import { getCovilBonuses } from './covil.js';
import type {
  MonsterInstance,
  SaveSnapshot,
  SkillTarget,
  SkillUpgradeKind,
  SkillUpgradePick,
  SkillUpgradeState,
  SpeciesId,
} from './types.js';

export const MAX_STARS = skillUpgradeConfigJson.maxStars as number;
export const MAX_SKILL_LEVEL = skillUpgradeConfigJson.maxSkillLevel as number;

const DELTAS = skillUpgradeConfigJson.deltas as {
  damageMultiplier: number;
  cooldownSec: number;
  cooldownMinSec: number;
  healMultiplier: number;
  auraModValue: number;
  aoeRadius: number;
};

const TARGET_CHAINS = skillUpgradeConfigJson.targetChains as Record<string, SkillTarget[]>;

export interface SkillUpgradeOption {
  kind: SkillUpgradeKind;
  label: string;
  preview: string;
  /** Para auraMod: stat alvo. */
  stat?: string;
}

export function normalizeMonster(monster: MonsterInstance): MonsterInstance {
  return {
    ...monster,
    stars: monster.stars ?? 0,
    skillUpgrades: monster.skillUpgrades ?? {},
    activeSkills: monster.activeSkills ?? [],
  };
}

export function findMonsterBySpecies(
  save: SaveSnapshot,
  speciesId: SpeciesId
): MonsterInstance | undefined {
  return save.monsters.find((m) => m.speciesId === speciesId);
}

export function getActiveSkillSlotCount(save: SaveSnapshot): number {
  return getCovilBonuses(save).activeSkillSlots;
}

export function getSkillUpgradeBudget(monster: MonsterInstance): number {
  const m = normalizeMonster(monster);
  const spent = Object.values(m.skillUpgrades ?? {}).reduce(
    (sum, s) => sum + (s?.level ?? 0),
    0
  );
  return Math.max(0, (m.stars ?? 0) - spent);
}

function getSpeciesSkills(speciesId: string) {
  return speciesData.species.find((s) => s.id === speciesId)?.skills ?? [];
}

function targetChainFor(skill: SkillDefinition): SkillTarget[] {
  if (skill.target === 'self') return TARGET_CHAINS.self;
  if (
    skill.target === 'lowest_hp_player' ||
    skill.target === 'all_players_in_range' ||
    skill.target === 'front_player'
  ) {
    return TARGET_CHAINS.ally;
  }
  return TARGET_CHAINS.enemy;
}

function countPickKind(picks: SkillUpgradePick[], kind: SkillUpgradeKind, stat?: string): number {
  return picks.filter((p) => {
    if (p.kind !== kind) return false;
    if (kind === 'auraMod' && stat) return p.kind === 'auraMod' && p.stat === stat;
    return true;
  }).length;
}

export function resolveEffectiveSkill(
  skillId: string,
  upgradeState?: SkillUpgradeState
): SkillDefinition | undefined {
  const base = getSkillDef(skillId);
  if (!base) return undefined;
  if (!upgradeState?.picks?.length) return { ...base };

  const picks = upgradeState.picks;
  const skill: SkillDefinition = {
    ...base,
    auraMods: base.auraMods?.map((a) => ({ ...a })),
  };

  const dmgStacks = countPickKind(picks, 'damageMultiplier');
  if (dmgStacks > 0) {
    skill.damageMultiplier = base.damageMultiplier + dmgStacks * DELTAS.damageMultiplier;
  }

  const cdStacks = countPickKind(picks, 'cooldownSec');
  if (cdStacks > 0 && base.cooldownSec > 0) {
    skill.cooldownSec = Math.max(
      DELTAS.cooldownMinSec,
      base.cooldownSec + cdStacks * DELTAS.cooldownSec
    );
  }

  const healStacks = countPickKind(picks, 'healMultiplier');
  if (healStacks > 0 && base.healMultiplier) {
    skill.healMultiplier = base.healMultiplier + healStacks * DELTAS.healMultiplier;
  }

  const aoeStacks = countPickKind(picks, 'aoeRadius');
  if (aoeStacks > 0 && base.aoeRadius) {
    skill.aoeRadius = base.aoeRadius + aoeStacks * DELTAS.aoeRadius;
  }

  if (countPickKind(picks, 'target') > 0) {
    const chain = targetChainFor(base);
    const idx = chain.indexOf(base.target);
    const upgradeIdx = Math.min(chain.length - 1, idx + countPickKind(picks, 'target'));
    if (upgradeIdx >= 0) skill.target = chain[upgradeIdx];
  }

  if (skill.auraMods?.length) {
    for (const aura of skill.auraMods) {
      const stacks = countPickKind(picks, 'auraMod', aura.stat);
      if (stacks > 0) {
        aura.value = aura.value + stacks * DELTAS.auraModValue;
      }
    }
  }

  return skill;
}

export function getAvailableUpgradeOptions(
  skillId: string,
  currentState?: SkillUpgradeState
): SkillUpgradeOption[] {
  const base = getSkillDef(skillId);
  if (!base) return [];
  const level = currentState?.level ?? 0;
  if (level >= MAX_SKILL_LEVEL) return [];

  const effective = resolveEffectiveSkill(skillId, currentState);
  if (!effective) return [];

  const picks = currentState?.picks ?? [];
  const options: SkillUpgradeOption[] = [];

  if (base.damageMultiplier > 0) {
    options.push({
      kind: 'damageMultiplier',
      label: 'Dano',
      preview: `+${(DELTAS.damageMultiplier * 100).toFixed(0)}% mult. dano`,
    });
  }

  if (base.cooldownSec > 0 && effective.cooldownSec > DELTAS.cooldownMinSec) {
    options.push({
      kind: 'cooldownSec',
      label: 'Recarga',
      preview: `${DELTAS.cooldownSec}s recarga`,
    });
  }

  if (base.healMultiplier && base.healMultiplier > 0) {
    options.push({
      kind: 'healMultiplier',
      label: 'Cura',
      preview: `+${(DELTAS.healMultiplier * 100).toFixed(0)}% cura`,
    });
  }

  if (base.aoeRadius) {
    options.push({
      kind: 'aoeRadius',
      label: 'Raio AoE',
      preview: `+${DELTAS.aoeRadius} raio`,
    });
  }

  if (base.auraMods?.length) {
    for (const aura of base.auraMods) {
      options.push({
        kind: 'auraMod',
        label: `Aura ${aura.stat}`,
        preview: `+${(DELTAS.auraModValue * 100).toFixed(0)}% ${aura.stat}`,
        stat: aura.stat,
      });
    }
  }

  const chain = targetChainFor(base);
  const currentTarget = effective.target;
  const idx = chain.indexOf(currentTarget);
  if (idx >= 0 && idx < chain.length - 1) {
    const next = chain[idx + 1];
    options.push({
      kind: 'target',
      label: 'Alvo',
      preview: `→ ${next}`,
    });
  }

  return options;
}

function isSkillUnlocked(speciesId: string, skillId: string, level: number): boolean {
  const entry = getSpeciesSkills(speciesId).find((s) => s.id === skillId);
  return entry ? entry.unlockLevel <= level : false;
}

function isActiveSkill(skillId: string): boolean {
  const def = getSkillDef(skillId);
  return !!def && def.cooldownSec > 0;
}

function autoPickActiveSkills(
  speciesId: string,
  level: number,
  slotCount: number
): string[] {
  const unlocked = getSpeciesSkills(speciesId).filter((s) => s.unlockLevel <= level);
  const active = unlocked
    .filter((s) => isActiveSkill(s.id))
    .sort((a, b) => b.unlockLevel - a.unlockLevel);
  return active.slice(0, Math.max(1, slotCount)).map((s) => s.id);
}

export function skillIdsForMonsterInstance(
  monster: MonsterInstance,
  activeSkillSlots: number
): string[] {
  const m = normalizeMonster(monster);
  const unlocked = getSpeciesSkills(m.speciesId).filter((s) => s.unlockLevel <= m.level);
  const passive: string[] = [];
  for (const s of unlocked) {
    if (!isActiveSkill(s.id)) passive.push(s.id);
  }

  let actives = [...m.activeSkills].filter(
    (id) => isSkillUnlocked(m.speciesId, id, m.level) && isActiveSkill(id)
  );
  if (actives.length === 0) {
    actives = autoPickActiveSkills(m.speciesId, m.level, activeSkillSlots);
  } else {
    actives = actives.slice(0, activeSkillSlots);
  }

  return [...passive, ...actives];
}

export function buildSkillOverrides(monster: MonsterInstance): Record<string, SkillDefinition> {
  const m = normalizeMonster(monster);
  const overrides: Record<string, SkillDefinition> = {};
  for (const skillId of Object.keys(m.skillUpgrades ?? {})) {
    const state = m.skillUpgrades![skillId];
    if (!state?.level) continue;
    const resolved = resolveEffectiveSkill(skillId, state);
    if (resolved) overrides[skillId] = resolved;
  }
  return overrides;
}

export function upgradeMonsterSkill(
  save: SaveSnapshot,
  monsterId: string,
  skillId: string,
  pick: SkillUpgradePick
): SaveSnapshot | { error: string } {
  const monster = save.monsters.find((m) => m.instanceId === monsterId);
  if (!monster) return { error: 'monster_not_found' };
  if (!isSkillUnlocked(monster.speciesId, skillId, monster.level)) {
    return { error: 'skill_locked' };
  }
  if (getSkillUpgradeBudget(monster) <= 0) return { error: 'no_upgrade_points' };

  const m = normalizeMonster(monster);
  const current = m.skillUpgrades[skillId] ?? { level: 0, picks: [] };
  if (current.level >= MAX_SKILL_LEVEL) return { error: 'skill_max_level' };

  const options = getAvailableUpgradeOptions(skillId, current);
  const valid = options.some((o) => {
    if (o.kind !== pick.kind) return false;
    if (pick.kind === 'auraMod' && o.stat) return pick.stat === o.stat;
    return true;
  });
  if (!valid) return { error: 'invalid_upgrade_pick' };

  const nextState: SkillUpgradeState = {
    level: current.level + 1,
    picks: [...current.picks, pick],
  };

  const monsters = save.monsters.map((mon) =>
    mon.instanceId === monsterId
      ? normalizeMonster({
          ...mon,
          skillUpgrades: { ...normalizeMonster(mon).skillUpgrades, [skillId]: nextState },
        })
      : mon
  );
  return { ...save, monsters };
}

export function setMonsterActiveSkills(
  save: SaveSnapshot,
  monsterId: string,
  skillIds: string[]
): SaveSnapshot | { error: string } {
  const monster = save.monsters.find((m) => m.instanceId === monsterId);
  if (!monster) return { error: 'monster_not_found' };

  const slotCount = getActiveSkillSlotCount(save);
  if (skillIds.length > slotCount) return { error: 'too_many_active_skills' };

  for (const id of skillIds) {
    if (!isActiveSkill(id)) return { error: 'not_active_skill' };
    if (!isSkillUnlocked(monster.speciesId, id, monster.level)) {
      return { error: 'skill_locked' };
    }
  }

  const monsters = save.monsters.map((mon) =>
    mon.instanceId === monsterId
      ? normalizeMonster({ ...mon, activeSkills: [...skillIds] })
      : mon
  );
  return { ...save, monsters };
}

export function toggleMonsterActiveSkill(
  save: SaveSnapshot,
  monsterId: string,
  skillId: string
): SaveSnapshot | { error: string } {
  const monster = save.monsters.find((m) => m.instanceId === monsterId);
  if (!monster) return { error: 'monster_not_found' };
  if (!isActiveSkill(skillId)) return { error: 'not_active_skill' };
  if (!isSkillUnlocked(monster.speciesId, skillId, monster.level)) {
    return { error: 'skill_locked' };
  }

  const m = normalizeMonster(monster);
  const slotCount = getActiveSkillSlotCount(save);
  const current = m.activeSkills;
  const idx = current.indexOf(skillId);

  if (idx >= 0) {
    return setMonsterActiveSkills(
      save,
      monsterId,
      current.filter((id) => id !== skillId)
    );
  }
  if (current.length >= slotCount) return { error: 'active_slots_full' };
  return setMonsterActiveSkills(save, monsterId, [...current, skillId]);
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createMonsterFromContract(
  save: SaveSnapshot,
  payload: {
    speciesId: SpeciesId;
    geneSeed: string;
    rarity: string;
    level?: number;
  }
): SaveSnapshot {
  const id = uuid();
  const monster: MonsterInstance = normalizeMonster({
    instanceId: id,
    speciesId: payload.speciesId,
    level: payload.level ?? 1,
    xp: 0,
    geneSeed: payload.geneSeed,
    rarity: payload.rarity as MonsterInstance['rarity'],
    gear: {},
    stars: 0,
    skillUpgrades: {},
    activeSkills: [],
  });

  let formation = [...save.formation];
  const empty = formation.findIndex((s) => s === null);
  if (empty >= 0 && empty < save.formationSlots) {
    formation[empty] = id;
  }
  return {
    ...save,
    monsters: [...save.monsters, monster],
    formation,
  };
}

export function bumpMonsterStars(
  save: SaveSnapshot,
  speciesId: SpeciesId
): SaveSnapshot | { error: string } {
  const monster = findMonsterBySpecies(save, speciesId);
  if (!monster) return { error: 'monster_not_found' };
  const m = normalizeMonster(monster);
  if (m.stars >= MAX_STARS) return { error: 'max_stars' };

  const monsters = save.monsters.map((mon) =>
    mon.speciesId === speciesId
      ? normalizeMonster({ ...mon, stars: (normalizeMonster(mon).stars ?? 0) + 1 })
      : mon
  );
  return { ...save, monsters };
}

/** Aplica contrato: cria monstro 0★ ou ascende +1★ (por espécie). */
export function applyContractAscension(
  save: SaveSnapshot,
  contract: { speciesId: SpeciesId; geneSeed: string; rarity: string },
  options?: { level?: number }
): SaveSnapshot | { error: string } {
  const existing = findMonsterBySpecies(save, contract.speciesId);
  if (!existing) {
    return createMonsterFromContract(save, {
      speciesId: contract.speciesId,
      geneSeed: contract.geneSeed,
      rarity: contract.rarity,
      level: options?.level,
    });
  }
  const m = normalizeMonster(existing);
  if (m.stars >= MAX_STARS) return { error: 'max_stars' };
  return bumpMonsterStars(save, contract.speciesId);
}

export type ContractActivationPreview = 'create' | 'ascend' | 'max_stars';

export function getContractActivationPreview(
  save: SaveSnapshot,
  speciesId: SpeciesId
): ContractActivationPreview {
  const existing = findMonsterBySpecies(save, speciesId);
  if (!existing) return 'create';
  if (normalizeMonster(existing).stars >= MAX_STARS) return 'max_stars';
  return 'ascend';
}

export function migrateMonstersAscension(save: SaveSnapshot): SaveSnapshot {
  const bySpecies = new Map<string, MonsterInstance[]>();
  for (const m of save.monsters) {
    const list = bySpecies.get(m.speciesId) ?? [];
    list.push(m);
    bySpecies.set(m.speciesId, list);
  }

  const kept: MonsterInstance[] = [];
  const removedIds = new Set<string>();

  for (const [, group] of bySpecies) {
    const sorted = [...group].sort((a, b) => {
      if (b.level !== a.level) return b.level - a.level;
      return b.xp - a.xp;
    });
    const primary = normalizeMonster(sorted[0]);
    const extraStars = Math.min(MAX_STARS - (primary.stars ?? 0), sorted.length - 1);
    kept.push(
      normalizeMonster({
        ...primary,
        stars: Math.min(MAX_STARS, (primary.stars ?? 0) + extraStars),
      })
    );
    for (let i = 1; i < sorted.length; i++) {
      removedIds.add(sorted[i].instanceId);
    }
  }

  const formation = save.formation.map((id) =>
    id && removedIds.has(id) ? null : id
  );

  return { ...save, monsters: kept, formation };
}
