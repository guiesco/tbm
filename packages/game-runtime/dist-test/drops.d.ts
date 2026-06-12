import type { GearItem, InventoryItem, SaveSnapshot } from './types.js';
/** @deprecated Use rollGearBaseStats via createGearItem. */
export declare function rollGearStats(itemLevel: number, rarity: string, rng: () => number, gearType?: GearItem['gearType']): import("./gear.js").FlatGearStats;
export declare function rollKillDrop(save: SaveSnapshot, dropTableId: string, rng: () => number, dropRatePermille?: number, chestDropBonusPermille?: number): Promise<{
    save: SaveSnapshot;
    item?: InventoryItem;
    gold: number;
    message?: string;
}>;
export declare function openChest(save: SaveSnapshot, chestInstanceId: string, rng?: () => number): Promise<{
    save: SaveSnapshot;
    gold: number;
    item?: InventoryItem;
    message?: string;
} | {
    error: string;
    message?: string;
}>;
export declare function grantBossChest(save: SaveSnapshot, chestId: string): {
    save: SaveSnapshot;
    message?: string;
};
