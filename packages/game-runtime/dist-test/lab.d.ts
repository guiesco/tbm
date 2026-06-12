import type { ContractItem, Rarity, SaveSnapshot } from './types.js';
export declare const LAB_MAX_LEVEL = 50;
/** XP necessário para subir do nível `level` para `level + 1`. */
export declare function labXpToNextLevel(level: number): number;
/** XP total acumulado para atingir o nível informado (nível 1 = 0). */
export declare function totalLabXpForLevel(level: number): number;
export declare function getLabXpProgress(labXp: number, labLevel: number): {
    xpInLevel: number;
    xpToNext: number;
    pct: number;
};
export interface LabUnlockItem {
    id: string;
    label: string;
}
export interface LabUnlockMilestone {
    level: number;
    items: LabUnlockItem[];
}
/** Marcos de desbloqueio do Lab agrupados por nível (funções, gates de fusão, etc.). */
export declare function getLabUnlockMilestones(): LabUnlockMilestone[];
export declare function recycleItem(save: SaveSnapshot, itemId: string): SaveSnapshot | {
    error: string;
};
export declare function suggestFusionBatch(save: SaveSnapshot, options?: {
    lockedIds?: string[];
    targetRarity?: Rarity;
}): {
    itemIds: string[];
} | {
    error: string;
};
export declare function fuseItems(save: SaveSnapshot, itemIds: string[]): SaveSnapshot | {
    error: string;
};
export declare function getExportTax(rarity: string): number;
export declare function payExportTax(save: SaveSnapshot, rarity: string): SaveSnapshot | {
    error: string;
};
/** Gate de nível do Lab por função (lab-config.json). */
export declare function getLabFunctionGate(functionId: string): {
    id: string;
    name: string;
    minLabLevel: number;
    maxInputItems?: number;
    minGearRarity?: string;
} | undefined;
export declare function isLabFunctionUnlocked(save: SaveSnapshot, functionId: string): boolean;
export declare function countMaterial(save: SaveSnapshot, materialKey: string): number;
/** Consome N unidades de um material (decrementa count / remove stacks). */
export declare function consumeMaterial(save: SaveSnapshot, materialKey: string, count?: number): SaveSnapshot | {
    error: string;
};
/**
 * Incubação (Lab 3+): contrato + incubate_egg → monstro com head-start de
 * nível 5. Contratos Arcana+ também exigem uma Pedra de Alfa.
 */
export declare function incubateContract(save: SaveSnapshot, contractId: string): SaveSnapshot | {
    error: string;
};
/** Marca (Lab 5+, gear uncommon+): mark_spore → +10% stats, uma vez por item. */
export declare function markGear(save: SaveSnapshot, gearId: string): SaveSnapshot | {
    error: string;
};
/**
 * Limpeza (Lab 5+): reroll dos stats do gear. Consome slime_gel ×2
 * (void_shard para Immortal+). Remove a marca.
 */
export declare function cleanseGear(save: SaveSnapshot, gearId: string, rng?: () => number): SaveSnapshot | {
    error: string;
};
/** Oferenda (Lab 8+): converte moedas/fragmentos em gold. */
export declare function offerMaterial(save: SaveSnapshot, materialKey: string): SaveSnapshot | {
    error: string;
};
/**
 * Runa gravada (Lab 10+, gear Immortal+): rune_ichor → bônus flat
 * proporcional ao nível do item, uma vez por item.
 */
export declare function engraveRune(save: SaveSnapshot, gearId: string): SaveSnapshot | {
    error: string;
};
/** Selo (Lab 15+): seal_dust → contrato selado (exigido para exportar Arcana+). */
export declare function sealContract(save: SaveSnapshot, contractId: string): SaveSnapshot | {
    error: string;
};
/** Validação de exportação: Immortal+ sempre; Arcana+ exige selo do Lab. */
export declare function validateContractExport(contract: ContractItem): {
    ok: true;
} | {
    error: string;
};
export declare function fuseMonsterContracts(save: SaveSnapshot, contractIdA: string, contractIdB: string, options?: {
    useFusionCore?: boolean;
}): SaveSnapshot | {
    error: string;
};
