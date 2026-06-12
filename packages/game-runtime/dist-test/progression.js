import { balanceConfig, xpTable } from './data.js';
export function xpToLevel(level) {
    const entry = xpTable.levels.find((e) => e.level === level);
    return entry?.xpToNext ?? 0;
}
export function totalXpForLevel(level) {
    const entry = xpTable.levels.find((e) => e.level === level);
    return entry?.xpTotal ?? 0;
}
export function addXp(monster, amount) {
    let { level, xp } = monster;
    xp += amount;
    while (level < 100 && xp >= xpToLevel(level)) {
        xp -= xpToLevel(level);
        level++;
    }
    return { level, xp, leveledUp: level > monster.level };
}
export const RARITY_ORDER = [
    'common',
    'uncommon',
    'rare',
    'legendary',
    'immortal',
    'arcana',
    'celestial',
];
export function nextRarity(r) {
    const i = RARITY_ORDER.indexOf(r);
    if (i < 0 || i >= RARITY_ORDER.length - 1)
        return null;
    return RARITY_ORDER[i + 1];
}
export function recycleGoldByRarity(rarity) {
    return balanceConfig.recycleGoldByRarity[rarity] ?? 5;
}
