import stagesJson from '@tbm/game-data/data/stages.json' with { type: 'json' };
import speciesJson from '@tbm/game-data/data/species.json' with { type: 'json' };
import enemiesJson from '@tbm/game-data/data/enemies.json' with { type: 'json' };
import covilJson from '@tbm/game-data/data/covil-tree.json' with { type: 'json' };
import labJson from '@tbm/game-data/data/lab-config.json' with { type: 'json' };
import dropsJson from '@tbm/game-data/data/drop-tables-sample.json' with { type: 'json' };
import chestLootJson from '@tbm/game-data/data/chest-loot-tables.json' with { type: 'json' };
import xpTableJson from '@tbm/game-data/data/xp-table.json' with { type: 'json' };
import balanceConfigJson from '@tbm/game-data/data/balance-config.json' with { type: 'json' };
import bossScriptsJson from '@tbm/game-data/data/boss-scripts.json' with { type: 'json' };

export const stagesData = stagesJson as {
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
    requiresClear: { act: number; stage: number; difficulty: string } | null;
    portalUnlock: boolean;
  }>;
};

export const speciesData = speciesJson as {
  species: Array<{
    id: string;
    name: string;
    unlockGoldCost: number;
    baseStats: Record<string, number>;
    allowedGearTags: string[];
    element: string;
    baseDelivery?: string;
    skills?: Array<{ id: string; unlockLevel: number; type: string }>;
  }>;
};

export const enemiesData = enemiesJson as {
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

export const bossScripts = bossScriptsJson as {
  bosses: Array<{
    id: string;
    phases: Array<{ hpBelow: number; skills: string[] }>;
  }>;
};

export const covilData = covilJson as {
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

export const labData = labJson as {
  functions: Array<{
    id: string;
    name: string;
    minLabLevel: number;
    maxInputItems?: number;
    minGearRarity?: string;
  }>;
  fusionGates: Array<{ maxOutputRarity: string; minLabLevel: number }>;
  monsterFusionUnlockLabLevel: number;
  xpPerAction: Record<string, number>;
};

export const dropTables = dropsJson as {
  tables: Array<{
    id: string;
    entries: Array<Record<string, unknown>>;
  }>;
};

export const chestLootTables = chestLootJson as {
  tables: Array<{
    id: string;
    entries: Array<Record<string, unknown>>;
  }>;
};

export const xpTable = xpTableJson as {
  maxLevel: number;
  levels: Array<{ level: number; xpToNext: number; xpTotal: number }>;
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

export const balanceConfig = balanceConfigJson as {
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
