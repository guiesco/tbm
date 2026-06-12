import type { ChestItem, GearItem, InventoryItem, MaterialItem, SaveSnapshot } from './types.js';
export declare const inventoryConfig: {
    baseGearMaterialCapacity: number;
    baseMaterialCapacity: number;
    baseContractCapacity: number;
    baseChestSlots: number;
    maxChestSlots: number;
    contractsUncapped: boolean;
    stashPageSize: number;
    chestOverflowGold: number;
};
export interface InventoryLimits {
    gearCapacity: number;
    materialCapacity: number;
    contractCapacity: number;
    chestSlotCount: number;
    chestDropBonusPermille: number;
}
export declare function getInventoryLimits(save: SaveSnapshot): InventoryLimits;
/** Gear desequipado — ocupa slot do inventário de equipamentos. */
export declare function countUnequippedGear(save: SaveSnapshot): number;
/** Stacks de material no inventário. */
export declare function countMaterials(save: SaveSnapshot): number;
/** Contratos no inventário. */
export declare function countContracts(save: SaveSnapshot): number;
/** @deprecated Use countUnequippedGear — materiais têm limite próprio. */
export declare function countGearAndMaterials(save: SaveSnapshot): number;
/** IDs de gear atualmente equipados em algum monstro. */
export declare function getEquippedGearIds(save: SaveSnapshot): Set<string>;
export declare function isGearEquipped(save: SaveSnapshot, gearId: string): boolean;
/** Gear no inventário que não está equipado em nenhum monstro. */
export declare function getUnequippedGear(save: SaveSnapshot): GearItem[];
export declare function ensureChestSlotsArray(save: SaveSnapshot): (ChestItem | null)[];
export declare function isInventoryItemNew(save: SaveSnapshot, itemId: string): boolean;
export declare function markInventoryItemNew(save: SaveSnapshot, itemId: string): SaveSnapshot;
export declare function clearInventoryItemNew(save: SaveSnapshot, itemId: string): SaveSnapshot;
export declare function clearInventoryItemsNew(save: SaveSnapshot, itemIds: string[]): SaveSnapshot;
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
} | {
    error: string;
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
