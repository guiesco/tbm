import type { CombatSessionView, SaveSnapshot } from './types.js';
export declare class StageRunner {
    private onSaveChange;
    private save;
    private combat;
    private waveIndex;
    private enemiesSpawned;
    private phase;
    private rngSeed;
    private killCount;
    private lastEvent?;
    private floaters;
    private vfxList;
    private floaterSeq;
    private vfxSeq;
    /** Timers (ms restantes) por regra de auto-open do Covil. */
    private autoOpenTimers;
    /** Cooldown de respawn após derrota (consequência leve). */
    private defeatTimerMs;
    /** Última vez (epoch ms) que cada unidade tomou dano — usado pro hit flash. */
    private lastHitAt;
    private combatStats;
    private dropLog;
    private dropTotals;
    private dropLogSeq;
    constructor(save: SaveSnapshot, onSaveChange: (s: SaveSnapshot) => void);
    getSave(): SaveSnapshot;
    setSave(save: SaveSnapshot): void;
    private resolveLabel;
    private mapUnits;
    private resetSessionLogs;
    private ensureCombatStat;
    private aggregateCombatStats;
    private ingestEvents;
    private pruneFloaters;
    getView(): CombatSessionView;
    start(stageId?: string): void;
    private continueAfterStageClear;
    private spawnWave;
    /** Nós auto_open_chest do Covil: abre baús sozinho a cada cooldown. */
    private tickAutoOpen;
    /** Bosses trocam de fase conforme o HP cai (boss-scripts.json). */
    private applyBossPhases;
    tick(deltaMs: number): Promise<void>;
}
