import type { SaveSnapshot } from './types.js';
export declare const STAGE_PROGRESSION_ORDER: string[];
export declare function getStageById(id: string): {
    id: string;
    act: number;
    stage: number;
    difficulty: string;
    displayName: string;
    recommendedLevel: number;
    enemyWaves: Array<{
        waveIndex: number;
        enemies: Array<{
            enemyId: string;
            count: number;
            hpScale: number;
            dmgScale: number;
            levelOffset?: number;
        }>;
    }>;
    dropTableId: string;
    dropRatePermille: number;
    bossChestId?: string | null;
    requiresClear: {
        act: number;
        stage: number;
        difficulty: string;
    } | null;
    portalUnlock: boolean;
} | undefined;
export declare function isStageUnlocked(save: SaveSnapshot, stageId: string): boolean;
export declare function listUnlockedStages(save: SaveSnapshot): {
    id: string;
    act: number;
    stage: number;
    difficulty: string;
    displayName: string;
    recommendedLevel: number;
    enemyWaves: Array<{
        waveIndex: number;
        enemies: Array<{
            enemyId: string;
            count: number;
            hpScale: number;
            dmgScale: number;
            levelOffset?: number;
        }>;
    }>;
    dropTableId: string;
    dropRatePermille: number;
    bossChestId?: string | null;
    requiresClear: {
        act: number;
        stage: number;
        difficulty: string;
    } | null;
    portalUnlock: boolean;
}[];
export declare function getNextProgressionStageId(save: SaveSnapshot, afterStageId: string): string | null;
export declare function resolveIdleStageAfterClear(save: SaveSnapshot, clearedStageId: string): {
    save: SaveSnapshot;
    stageId: string;
};
export declare function onStageClear(save: SaveSnapshot, stageId: string): SaveSnapshot;
