import type { SaveSnapshot, SpeciesId } from './types.js';
export declare function createNewSave(steamId: string): SaveSnapshot;
export declare function loadSave(snapshot: SaveSnapshot): SaveSnapshot;
export declare function computeSaveHash(snapshot: SaveSnapshot): string;
export declare function mergeSaves(local: SaveSnapshot | null, remote: SaveSnapshot | null): SaveSnapshot;
export declare function saveMetadata(snapshot: SaveSnapshot): {
    covilNodeCount: number;
    maxMonsterLevel: number;
    clearedStageCount: number;
};
export declare function unlockSpecies(save: SaveSnapshot, speciesId: SpeciesId, cost: number): SaveSnapshot | {
    error: string;
};
