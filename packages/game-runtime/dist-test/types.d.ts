export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'immortal' | 'arcana' | 'celestial';
export type SpeciesId = 'bulwark' | 'sporeling' | 'emberling' | 'stingwing' | 'trapjaw' | 'ragehorn';
export type IdleMode = 'advance' | 'repeat';
export type GearSlot = 'weapon' | 'armor' | 'accessory';
export type GearType = 'claw' | 'fang' | 'shell' | 'carapace' | 'hide' | 'gloves' | 'boots' | 'amulet' | 'ring' | 'bracer' | 'orb' | 'tome' | 'bolt' | 'trap_core' | 'stinger' | 'helmet' | 'tail_guard' | 'nest_charm' | 'earring' | 'relic';
export interface StatModifier {
    stat: string;
    modType: 'flat' | 'additive' | 'multiplicative';
    value: number;
    source?: 'base' | 'item' | 'attribute' | 'passive' | 'covil' | 'status' | 'buff' | 'environment';
}
export interface GearItem {
    id: string;
    type: 'gear';
    gearType: GearType;
    rarity: Rarity;
    itemLevel: number;
    baseStats: StatModifier[];
    /** Tags de espécie permitidas (interseção com allowedGearTags da espécie). */
    allowedSpeciesTags?: string[];
    proceduralKey?: string;
    /** Lab: marca (+10% stats, uma vez por item). */
    marked?: boolean;
    /** Lab: runa gravada (bônus flat, uma vez por item). */
    runeEngraved?: boolean;
}
export interface MaterialItem {
    id: string;
    type: 'material';
    materialKey: string;
    rarity: Rarity;
    count: number;
}
export interface ChestItem {
    id: string;
    type: 'chest';
    chestId: string;
}
export interface ContractItem {
    id: string;
    type: 'contract';
    speciesId: SpeciesId;
    rarity: Rarity;
    geneSeed: string;
    /** Lab: selo de exportação (obrigatório para exportar Arcana+). */
    sealed?: boolean;
}
export type InventoryItem = GearItem | MaterialItem | ChestItem | ContractItem;
/** Alvo de skill (espelha combat-engine SkillTarget). */
export type SkillTarget = 'front_enemy' | 'lowest_hp_enemy' | 'nearest_enemy' | 'all_enemies_in_range' | 'front_player' | 'lowest_hp_player' | 'all_players_in_range' | 'self' | 'all_enemies';
export type SkillUpgradeKind = 'damageMultiplier' | 'cooldownSec' | 'healMultiplier' | 'auraMod' | 'target' | 'aoeRadius';
export type SkillUpgradePick = {
    kind: 'damageMultiplier';
} | {
    kind: 'cooldownSec';
} | {
    kind: 'healMultiplier';
} | {
    kind: 'auraMod';
    stat: string;
} | {
    kind: 'target';
} | {
    kind: 'aoeRadius';
};
export interface SkillUpgradeState {
    level: number;
    picks: SkillUpgradePick[];
}
export interface MonsterInstance {
    instanceId: string;
    speciesId: SpeciesId;
    level: number;
    xp: number;
    geneSeed?: string;
    rarity?: Rarity;
    gear: {
        weapon?: string;
        armor?: string;
        accessory?: string;
    };
    /** Ascensão via contratos: 0–5, orçamento total de upgrades de skill. */
    stars: number;
    skillUpgrades: Record<string, SkillUpgradeState>;
    /** Loadout de skills ativas (cooldown > 0) escolhidas pelo jogador. */
    activeSkills: string[];
}
export interface SaveSnapshot {
    steamId: string;
    saveVersion: number;
    lastSyncAt: string;
    covilRunesUnlocked: string[];
    formationSlots: number;
    formation: (string | null)[];
    labLevel: number;
    labXp: number;
    clearedStages: string[];
    difficultyUnlocked: string[];
    speciesUnlocked: SpeciesId[];
    currencies: {
        gold: number;
    };
    activeStageId: string;
    idleMode: IdleMode;
    lastClearedStageId: string;
    monsters: MonsterInstance[];
    inventory: InventoryItem[];
    chestSlots: (ChestItem | null)[];
    inventoryLockedIds?: string[];
    /** IDs de itens ainda não vistos no inventário (marca visual até hover). */
    inventoryNewIds?: string[];
    covilStatBonus: number;
    sessionGold: number;
    sessionXp: number;
    /** Marcas de Ascensão (prestígio): bônus global permanente por marca. */
    ascensionCount: number;
}
export interface CombatUnitView {
    id: string;
    team: 'player' | 'enemy';
    label: string;
    visualId: string;
    x: number;
    y: number;
    formationSlot: number;
    hp: number;
    maxHp: number;
    delivery: string;
    element: string;
    alive: boolean;
    isBoss?: boolean;
    /** true se tomou dano há pouco (hit flash na UI). */
    hit?: boolean;
}
export interface CombatFloatingText {
    id: string;
    x: number;
    y: number;
    text: string;
    kind: 'damage' | 'crit' | 'heal' | 'skill' | 'miss' | 'loot';
    ttlMs: number;
}
export interface CombatVfx {
    id: string;
    kind: 'projectile' | 'aoe' | 'melee' | 'death';
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    element: string;
    ttlMs: number;
}
export interface CombatUnitStatsEntry {
    unitId: string;
    label: string;
    team: 'player' | 'enemy';
    alive: boolean;
    damageDealt: number;
    healingDone: number;
    damageDefended: number;
}
export interface DropLogEntry {
    id: string;
    timestamp: number;
    enemyLabel: string;
    gold: number;
    /** XP concedido a cada monstro da formação neste kill. */
    xpPerMonster: number;
    chestId?: string;
}
export interface DropLogTotals {
    kills: number;
    gold: number;
    xp: number;
    chests: number;
}
export interface CombatSessionView {
    phase: 'idle' | 'fighting' | 'wave_clear' | 'stage_clear' | 'defeat';
    stageId: string;
    waveIndex: number;
    waveTotal: number;
    enemiesAlive: number;
    playerHpPct: number;
    lastEvent?: string;
    units: CombatUnitView[];
    floaters: CombatFloatingText[];
    vfx: CombatVfx[];
    combatStats: CombatUnitStatsEntry[];
    dropLog: DropLogEntry[];
    dropTotals: DropLogTotals;
}
