export type StatId =
  | 'attackDamage'
  | 'attackSpeed'
  | 'critChance'
  | 'critDamage'
  | 'maxHp'
  | 'armor'
  | 'fireResistance'
  | 'coldResistance'
  | 'lightningResistance'
  | 'chaosResistance'
  | 'allElementalResistance'
  | 'dodgeChance'
  | 'blockChance'
  | 'damageReduction'
  | 'damageAbsorption'
  | 'maxFireResistance'
  | 'maxColdResistance'
  | 'maxLightningResistance'
  | 'maxChaosResistance';

export type ModType = 'flat' | 'additive' | 'multiplicative';
export type ModSource =
  | 'base'
  | 'item'
  | 'attribute'
  | 'passive'
  | 'covil'
  | 'status'
  | 'buff'
  | 'environment';

export type Element = 'physical' | 'fire' | 'cold' | 'lightning' | 'chaos' | 'nature';
export type Delivery = 'melee' | 'projectile' | 'aoe' | 'summon' | 'dot' | 'trap';

export interface StatModifier {
  stat: StatId;
  modType: ModType;
  value: number;
  source: ModSource;
}

export interface StatBlock {
  modifiers: StatModifier[];
}

export interface CombatUnit {
  id: string;
  team: 'player' | 'enemy';
  stats: StatBlock;
  currentHp: number;
  formationSlot: number;
  x: number;
  y: number;
  element: Element;
  delivery: Delivery;
  attackRange: number;
  displayName: string;
  visualId: string;
  speciesId?: string;
  enemyArchetypeId?: string;
  level?: number;
  skillIds?: string[];
  /** Definições efetivas de skill (upgrades de ascensão). */
  skillOverrides?: Record<string, SkillDefinition>;
  isBoss?: boolean;
  moveSpeed?: number;
  /** @deprecated use formationSlot */
  position?: number;
}

export interface HitContext {
  attacker: CombatUnit;
  defender: CombatUnit;
  baseDamage: number;
  element: Element;
  delivery: Delivery;
  stageLevel: number;
}

export type SkillTarget =
  | 'front_enemy'
  | 'lowest_hp_enemy'
  | 'nearest_enemy'
  | 'all_enemies_in_range'
  | 'front_player'
  | 'lowest_hp_player'
  | 'all_players_in_range'
  | 'self'
  | 'all_enemies';

/** Modificador concedido passivamente por uma skill de aura (fonte única: skills.json). */
export interface SkillAuraMod {
  stat: StatId;
  modType: ModType;
  value: number;
}

export interface SkillDefinition {
  id: string;
  delivery: Delivery;
  element: Element;
  damageMultiplier: number;
  healMultiplier?: number;
  cooldownSec: number;
  target: SkillTarget;
  unlockLevel: number;
  aoeRadius?: number;
  range?: number;
  summonHp?: number;
  trapDelayMs?: number;
  auraMods?: SkillAuraMod[];
}

export type CombatEvent =
  | {
      type: 'damage';
      attackerId: string;
      targetId: string;
      amount: number;
      delivery: Delivery;
      element: Element;
      crit?: boolean;
      blocked?: boolean;
      mitigated?: number;
      skillId?: string;
    }
  | { type: 'heal'; targetId: string; amount: number; sourceId?: string; skillId?: string }
  | {
      type: 'skill_cast';
      casterId: string;
      skillId: string;
      delivery: Delivery;
      targets: string[];
    }
  | { type: 'miss'; attackerId: string; targetId: string };

export interface CombatState {
  units: CombatUnit[];
  stageLevel: number;
  tick: number;
  rngSeed: number;
  playerCooldowns?: Record<string, number>;
  enemyCooldowns?: Record<string, number>;
  skillCooldowns?: Record<string, Record<string, number>>;
  events: CombatEvent[];
  elapsedMs?: number;
  pendingTraps?: Array<{
    id: string;
    ownerId: string;
    skillId: string;
    x: number;
    y: number;
    triggersAt: number;
    damage: number;
    element: Element;
    delivery: Delivery;
    target: SkillTarget;
  }>;
}
