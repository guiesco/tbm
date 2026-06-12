export declare const stagesData: {
    stages: Array<{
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
    }>;
};
export declare const speciesData: {
    species: Array<{
        id: string;
        name: string;
        unlockGoldCost: number;
        baseStats: Record<string, number>;
        allowedGearTags: string[];
        element: string;
        baseDelivery?: string;
        skills?: Array<{
            id: string;
            unlockLevel: number;
            type: string;
        }>;
    }>;
};
export declare const enemiesData: {
    archetypes: Array<{
        id: string;
        name?: string;
        act?: number;
        element: string;
        delivery: string;
        isBoss?: boolean;
        tormentVariant?: boolean;
        skills?: string[];
    }>;
};
export declare const bossScripts: {
    bosses: Array<{
        id: string;
        phases: Array<{
            hpBelow: number;
            skills: string[];
        }>;
    }>;
};
export declare const covilData: {
    nodes: Array<{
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
    }>;
};
export declare const labData: {
    functions: Array<{
        id: string;
        name: string;
        minLabLevel: number;
        maxInputItems?: number;
        minGearRarity?: string;
    }>;
    fusionGates: Array<{
        maxOutputRarity: string;
        minLabLevel: number;
    }>;
    monsterFusionUnlockLabLevel: number;
    xpPerAction: Record<string, number>;
};
export declare const dropTables: {
    tables: Array<{
        id: string;
        entries: Array<Record<string, unknown>>;
    }>;
};
export declare const chestLootTables: {
    tables: Array<{
        id: string;
        entries: Array<Record<string, unknown>>;
    }>;
};
export declare const xpTable: {
    maxLevel: number;
    levels: Array<{
        level: number;
        xpToNext: number;
        xpTotal: number;
    }>;
};
export interface GearDropStatsConfig {
    attackBase: number;
    attackSpread: number;
    hpBase: number;
    hpSpread: number;
    armorBase: number;
    armorSpread: number;
    accessoryArmorChance: number;
    levelScale: number;
    rarityMultiplier: Record<string, number>;
}
export declare const balanceConfig: {
    levelScalePerLevel: number;
    covilStatMultiplier: number;
    goldPerKillBase: number;
    goldPerKillPerStage: number;
    goldPerKillPerAct: number;
    goldPerKillMaxBase: number;
    goldPerKillMaxPerStage: number;
    goldPerKillMaxPerAct: number;
    xpPerKillBase: number;
    xpPerKillPerStageLevel: number;
    stageClearBonusBase: number;
    stageClearBonusPerStage: number;
    stageClearDifficultyMult: Record<string, number>;
    monsterFusionMinLabLevel: number;
    monsterRarityStatBonusPerTier: number;
    ascensionStatBonusPerMark: number;
    ascensionRewardBonusPerMark: number;
    recycleGoldByRarity: Record<string, number>;
    exportTaxByRarity: Record<string, number>;
    gearDropStats: GearDropStatsConfig;
    fusionStats: {
        inputAverageWeight: number;
        attackBase: number;
        attackSpread: number;
        hpBase: number;
        hpSpread: number;
    };
};
