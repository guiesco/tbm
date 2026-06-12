export declare function xpToLevel(level: number): number;
export declare function totalXpForLevel(level: number): number;
export declare function addXp(monster: {
    level: number;
    xp: number;
}, amount: number): {
    level: number;
    xp: number;
    leveledUp: boolean;
};
export declare const RARITY_ORDER: readonly ["common", "uncommon", "rare", "legendary", "immortal", "arcana", "celestial"];
export declare function nextRarity(r: string): string | null;
export declare function recycleGoldByRarity(rarity: string): number;
