import { stagesData, balanceConfig } from './data.js';
import { grantBossChest } from './drops.js';
import { getCovilBonuses } from './covil.js';
import type { SaveSnapshot } from './types.js';

export const STAGE_PROGRESSION_ORDER = stagesData.stages.map((s) => s.id);

export function getStageById(id: string) {
  return stagesData.stages.find((s) => s.id === id);
}

export function isStageUnlocked(save: SaveSnapshot, stageId: string): boolean {
  const stage = getStageById(stageId);
  if (!stage) return false;
  if (!stage.requiresClear) return true;
  const req = stage.requiresClear;
  const requiredId = `${req.act}-${req.stage}-${req.difficulty}`;
  return save.clearedStages.includes(requiredId);
}

export function listUnlockedStages(save: SaveSnapshot) {
  return stagesData.stages.filter(
    (s) => s.portalUnlock && isStageUnlocked(save, s.id)
  );
}

export function getNextProgressionStageId(
  save: SaveSnapshot,
  afterStageId: string
): string | null {
  const start = STAGE_PROGRESSION_ORDER.indexOf(afterStageId) + 1;
  if (start <= 0) return null;
  for (let i = start; i < STAGE_PROGRESSION_ORDER.length; i++) {
    const id = STAGE_PROGRESSION_ORDER[i];
    if (isStageUnlocked(save, id)) return id;
  }
  return null;
}

export function resolveIdleStageAfterClear(
  save: SaveSnapshot,
  clearedStageId: string
): { save: SaveSnapshot; stageId: string } {
  const last = clearedStageId;
  const withLast = { ...save, lastClearedStageId: last };
  if (withLast.idleMode === 'repeat') {
    return { save: withLast, stageId: last };
  }
  const next = getNextProgressionStageId(withLast, clearedStageId);
  return { save: withLast, stageId: next ?? last };
}

export function onStageClear(save: SaveSnapshot, stageId: string): SaveSnapshot {
  const cleared = save.clearedStages.includes(stageId)
    ? save.clearedStages
    : [...save.clearedStages, stageId];
  const stage = getStageById(stageId);
  const diffMult = balanceConfig.stageClearDifficultyMult[stage?.difficulty ?? 'normal'] ?? 1;
  let bonus = Math.floor(
    (balanceConfig.stageClearBonusBase +
      (stage?.stage ?? 1) * balanceConfig.stageClearBonusPerStage) *
      (stage?.act ?? 1) *
      diffMult
  );
  // Stages de boss (stage 10) recebem o bônus gold_boss do Covil.
  if (stage?.stage === 10) {
    const covilBonuses = getCovilBonuses(save);
    bonus = Math.floor(bonus * (1 + covilBonuses.goldBossPercent));
  }
  const diff = new Set(save.difficultyUnlocked);
  if (stage?.act === 3 && stage.stage === 10 && stage.difficulty === 'normal') {
    diff.add('nightmare');
  }
  if (stage?.act === 3 && stage.stage === 10 && stage.difficulty === 'nightmare') {
    diff.add('hell');
  }
  if (stage?.act === 3 && stage.stage === 10 && stage.difficulty === 'hell') {
    diff.add('torment');
  }
  let next: SaveSnapshot = {
    ...save,
    clearedStages: cleared,
    difficultyUnlocked: [...diff],
    currencies: { gold: save.currencies.gold + bonus },
    sessionGold: save.sessionGold + bonus,
  };

  if (stage?.bossChestId) {
    const chest = grantBossChest(next, stage.bossChestId);
    next = chest.save;
  }

  return next;
}
