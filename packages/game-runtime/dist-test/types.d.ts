export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'immortal' | 'arcana' | 'celestial';
export type SpeciesId = 'bulwark' | 'sporeling' | 'emberling' | 'stingwing' | 'trapjaw' | 'ragehorn';
export type IdleMode = 'advance' | 'repeat';
export interface GearItem {
    id: string;
    type: 'gear';
    slot: 'weapon' | 'armor' | 'accessory';
    rarity: Rarity;
    level: number;
    stats: {
        attackDamage?: number;
        maxHp?: number;
        armor?: number;
    };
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
}
