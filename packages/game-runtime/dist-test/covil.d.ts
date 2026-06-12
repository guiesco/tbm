import type { SaveSnapshot } from './types.js';
export declare function getPurchasableNodes(save: SaveSnapshot, limit?: number): {
    nodeId: string;
    branchId?: string;
    goldCost: number;
    effect: {
        type: string;
        value?: number;
        stat?: string;
        chestType?: string;
        cooldownSec?: number;
    };
    requires: string[];
}[];
/** Soma dos nós stat_all comprados (fração direta: 0.01 = +1% HP/ATK). */
export declare function computeCovilStatBonus(covilRunesUnlocked: string[]): number;
export declare function purchaseNode(save: SaveSnapshot, nodeId: string): SaveSnapshot | {
    error: string;
};
export interface AutoOpenRule {
    chestType: string;
    cooldownSec: number;
}
export interface CovilBonuses {
    goldPerKillPercent: number;
    goldBossPercent: number;
    recycleGoldPercent: number;
    monsterXpPercent: number;
    recycleXpPercent: number;
    activeSkillSlots: number;
    /** Branch SE (combate): bônus aditivos por stat. */
    attackPercent: number;
    armorPercent: number;
    speedPercent: number;
    /** Branch central (war): eficiência offline extra por recurso. */
    offlineGoldPercent: number;
    offlineXpPercent: number;
    autoOpen: AutoOpenRule[];
}
export declare function getCovilBonuses(save: SaveSnapshot): CovilBonuses;
