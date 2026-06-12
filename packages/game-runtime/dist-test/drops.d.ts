import type { GearItem, InventoryItem, SaveSnapshot } from './types.js';
/** Stats de gear escalam com o nível do item e a raridade (config gearDropStats). */
export declare function rollGearStats(level: number, rarity: string, rng: () => number): GearItem['stats'];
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
