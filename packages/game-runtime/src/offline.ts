import { balanceConfig } from './data.js';
import { getCovilBonuses } from './covil.js';
import { getStageById } from './stages.js';
import { addXp } from './progression.js';
import type { SaveSnapshot } from './types.js';

/** Cap de 8h de ganhos offline (ver docs/game-design/ninho-lab-covil.md). */
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;
/** Eficiência base offline vs jogo ativo. */
export const OFFLINE_BASE_EFFICIENCY = 0.25;
/** Ritmo estimado de kills do combate ativo (1 kill a cada N segundos). */
const SECONDS_PER_KILL = 4;
/** Ausências menores que isso não geram relatório. */
const MIN_OFFLINE_MS = 60 * 1000;

export interface OfflineReport {
  elapsedMs: number;
  cappedMs: number;
  kills: number;
  gold: number;
  xpPerMonster: number;
  levelUps: Array<{ speciesId: string; level: number }>;
}

function diffGoldMult(difficulty: string): number {
  return difficulty === 'torment'
    ? 2
    : difficulty === 'hell'
      ? 1.6
      : difficulty === 'nightmare'
        ? 1.25
        : 1;
}

/**
 * Calcula ganhos offline com base no stage ativo: gold e XP estimados por kill
 * (sem drops de item/baú), escalados pela eficiência base + nós do Covil.
 */
export function applyOfflineProgress(
  save: SaveSnapshot,
  lastSeenIso: string | null | undefined,
  nowMs = Date.now()
): { save: SaveSnapshot; report: OfflineReport | null } {
  const lastSeen = lastSeenIso ? Date.parse(lastSeenIso) : NaN;
  if (!Number.isFinite(lastSeen)) return { save, report: null };
  const elapsedMs = nowMs - lastSeen;
  if (elapsedMs < MIN_OFFLINE_MS) return { save, report: null };

  const cappedMs = Math.min(elapsedMs, OFFLINE_CAP_MS);
  const stage = getStageById(save.activeStageId);
  const stageLevel = stage?.recommendedLevel ?? 1;
  const bonuses = getCovilBonuses(save);

  const kills = Math.floor(
    (cappedMs / 1000 / SECONDS_PER_KILL) * OFFLINE_BASE_EFFICIENCY
  );
  if (kills <= 0) return { save, report: null };

  // Gold médio por kill espelha a tabela sintética de drops do stage.
  const bc = balanceConfig;
  const act = stage?.act ?? 1;
  const stageNum = stage?.stage ?? 1;
  const mult = diffGoldMult(stage?.difficulty ?? 'normal');
  const goldMin = (bc.goldPerKillBase + stageNum * bc.goldPerKillPerStage + act * bc.goldPerKillPerAct) * mult;
  const goldMax =
    (bc.goldPerKillMaxBase + stageNum * bc.goldPerKillMaxPerStage + act * bc.goldPerKillMaxPerAct) * mult;
  const dropRate = (stage?.dropRatePermille ?? 100) / 1000;
  const avgGoldPerKill = ((goldMin + goldMax) / 2) * dropRate;

  const gold = Math.floor(
    kills * avgGoldPerKill * (1 + bonuses.offlineGoldPercent) * (1 + bonuses.goldPerKillPercent)
  );

  const xpPerKill =
    bc.xpPerKillBase + Math.floor(stageLevel * bc.xpPerKillPerStageLevel);
  const xpPerMonster = Math.floor(
    kills * xpPerKill * (1 + bonuses.offlineXpPercent) * (1 + bonuses.monsterXpPercent)
  );

  const levelUps: OfflineReport['levelUps'] = [];
  let monsters = save.monsters;
  for (const slotId of save.formation) {
    if (!slotId) continue;
    const monster = monsters.find((m) => m.instanceId === slotId);
    if (!monster) continue;
    const result = addXp(monster, xpPerMonster);
    if (result.leveledUp) {
      levelUps.push({ speciesId: monster.speciesId, level: result.level });
    }
    monsters = monsters.map((m) =>
      m.instanceId === slotId ? { ...m, level: result.level, xp: result.xp } : m
    );
  }

  const next: SaveSnapshot = {
    ...save,
    monsters,
    currencies: { gold: save.currencies.gold + gold },
    sessionGold: save.sessionGold + gold,
  };

  return {
    save: next,
    report: { elapsedMs, cappedMs, kills, gold, xpPerMonster, levelUps },
  };
}
