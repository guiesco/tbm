import type { SaveSnapshot } from './types.js';
/** Cap de 8h de ganhos offline (ver docs/game-design/ninho-lab-covil.md). */
export declare const OFFLINE_CAP_MS: number;
/** Eficiência base offline vs jogo ativo. */
export declare const OFFLINE_BASE_EFFICIENCY = 0.25;
export interface OfflineReport {
    elapsedMs: number;
    cappedMs: number;
    kills: number;
    gold: number;
    xpPerMonster: number;
    levelUps: Array<{
        speciesId: string;
        level: number;
    }>;
}
/**
 * Calcula ganhos offline com base no stage ativo: gold e XP estimados por kill
 * (sem drops de item/baú), escalados pela eficiência base + nós do Covil.
 */
export declare function applyOfflineProgress(save: SaveSnapshot, lastSeenIso: string | null | undefined, nowMs?: number): {
    save: SaveSnapshot;
    report: OfflineReport | null;
};
