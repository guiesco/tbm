import type { SaveSnapshot } from './types.js';
/** Stage final que libera a Ascensão. */
export declare const ASCENSION_GATE_STAGE = "3-10-torment";
export declare function canAscend(save: SaveSnapshot): boolean;
/** Multiplicador global de stats das marcas de Ascensão. */
export declare function ascensionStatMultiplier(save: SaveSnapshot): number;
/** Multiplicador de gold/XP das marcas de Ascensão. */
export declare function ascensionRewardMultiplier(save: SaveSnapshot): number;
/**
 * Ascensão: reseta progressão de stages e níveis dos monstros, mantendo
 * Covil, Lab, inventário, gold e espécies. Concede +1 Marca de Ascensão
 * (bônus global permanente de stats e recompensas).
 */
export declare function performAscension(save: SaveSnapshot): SaveSnapshot | {
    error: string;
};
