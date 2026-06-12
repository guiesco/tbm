import type { ChestItem, GearItem, InventoryItem, MaterialItem, SaveSnapshot } from './types.js';
export declare const inventoryConfig: {
    baseGearMaterialCapacity: number;
    baseChestSlots: number;
    maxChestSlots: number;
    contractsUncapped: boolean;
    stashPageSize: number;
    chestOverflowGold: number;
};
export interface InventoryLimits {
    gearMaterialCapacity: number;
    chestSlotCount: number;
    chestDropBonusPermille: number;
}
export declare function getInventoryLimits(save: SaveSnapshot): InventoryLimits;
/** Gear desequipado + materiais — itens que ocupam slot do inventário. */
export declare function countGearAndMaterials(save: SaveSnapshot): number;
/** IDs de gear atualmente equipados em algum monstro. */
export declare function getEquippedGearIds(save: SaveSnapshot): Set<string>;
export declare function isGearEquipped(save: SaveSnapshot, gearId: string): boolean;
/** Gear no inventário que não está equipado em nenhum monstro. */
export declare function getUnequippedGear(save: SaveSnapshot): GearItem[];
export declare function ensureChestSlotsArray(save: SaveSnapshot): (ChestItem | null)[];
export declare function organizeInventory(items: InventoryItem[]): InventoryItem[];
export declare function addGearOrMaterial(save: SaveSnapshot, item: GearItem | MaterialItem): {
    save: SaveSnapshot;
} | {
    error: string;
};
export declare function addContract(save: SaveSnapshot, item: Extract<InventoryItem, {
    type: 'contract';
}>): {
    save: SaveSnapshot;
};
export declare function addChestToSlots(save: SaveSnapshot, chestId: string): {
    save: SaveSnapshot;
    chest?: ChestItem;
} | {
    error: string;
};
export declare function migrateSave(snapshot: SaveSnapshot): SaveSnapshot;
export declare function normalizeSave(snapshot: SaveSnapshot): SaveSnapshot;
export declare function toggleInventoryLock(save: SaveSnapshot, itemId: string): SaveSnapshot;
