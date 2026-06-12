import type { GearItem, GearSlot, GearType, Rarity, SpeciesId, StatModifier } from './types.js';
export declare const gearTypesData: {
    types: Record<GearType, {
        slot: GearSlot;
        tags: string[];
        statProfile: "weapon" | "armor" | "accessory";
    }>;
    statProfiles: Record<string, {
        stats: string[];
    }>;
};
export declare const GEAR_TYPES: GearType[];
export interface FlatGearStats {
    attackDamage?: number;
    maxHp?: number;
    armor?: number;
}
export declare function getGearTypeDef(gearType: GearType): {
    slot: GearSlot;
    tags: string[];
    statProfile: "weapon" | "armor" | "accessory";
};
export declare function getGearSlot(gear: Pick<GearItem, 'gearType'>): GearSlot;
export declare function getGearTypeTags(gearType: GearType): string[];
export declare function flattenGearStats(gear: Pick<GearItem, 'baseStats'>): FlatGearStats;
export declare function gearStatScore(gear: GearItem): number;
/** Gera baseStats conforme o perfil do gearType (arma → ATK, armadura → armor+HP, etc.). */
export declare function rollGearBaseStats(gearType: GearType, itemLevel: number, rarity: string, rng: () => number): StatModifier[];
export declare function levelBracketFor(itemLevel: number): string;
export declare function pickGearType(rng: () => number, pool?: string[]): GearType;
export declare function createGearItem(params: {
    rarity: Rarity;
    itemLevel: number;
    gearType?: GearType;
    gearTypePool?: string[];
    rng: () => number;
    id?: string;
}): GearItem;
export declare function getSpeciesAllowedGearTags(speciesId: SpeciesId): string[];
/** Acessórios com tag universal equipam em qualquer espécie; demais exigem interseção de tags. */
export declare function canMonsterEquipGear(speciesId: SpeciesId, gear: Pick<GearItem, 'gearType' | 'allowedSpeciesTags'>): boolean;
/** Converte saves antigos (slot/level/stats) para o schema gear-item. */
export declare function migrateLegacyGearItem(raw: Record<string, unknown>): GearItem;
export declare function boostGearStats(gear: GearItem, factor: number): GearItem;
export declare function addFlatBonusToGearStats(gear: GearItem, bonuses: Partial<FlatGearStats>): GearItem;
export declare function fuseGearBaseStats(gears: GearItem[], outRarity: Rarity, rng: () => number): {
    gearType: GearType;
    baseStats: StatModifier[];
};
