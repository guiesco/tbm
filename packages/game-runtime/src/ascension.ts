import { balanceConfig } from './data.js';
import type { SaveSnapshot } from './types.js';

/** Stage final que libera a Ascensão. */
export const ASCENSION_GATE_STAGE = '3-10-torment';

export function canAscend(save: SaveSnapshot): boolean {
  return save.clearedStages.includes(ASCENSION_GATE_STAGE);
}

/** Multiplicador global de stats das marcas de Ascensão. */
export function ascensionStatMultiplier(save: SaveSnapshot): number {
  return 1 + (save.ascensionCount ?? 0) * balanceConfig.ascensionStatBonusPerMark;
}

/** Multiplicador de gold/XP das marcas de Ascensão. */
export function ascensionRewardMultiplier(save: SaveSnapshot): number {
  return 1 + (save.ascensionCount ?? 0) * balanceConfig.ascensionRewardBonusPerMark;
}

/**
 * Ascensão: reseta progressão de stages e níveis dos monstros, mantendo
 * Covil, Lab, inventário, gold e espécies. Concede +1 Marca de Ascensão
 * (bônus global permanente de stats e recompensas).
 */
export function performAscension(
  save: SaveSnapshot
): SaveSnapshot | { error: string } {
  if (!canAscend(save)) return { error: 'ascension_locked' };

  return {
    ...save,
    ascensionCount: (save.ascensionCount ?? 0) + 1,
    clearedStages: [],
    difficultyUnlocked: ['normal'],
    activeStageId: '1-1-normal',
    lastClearedStageId: '1-1-normal',
    idleMode: 'repeat',
    monsters: save.monsters.map((m) => ({ ...m, level: 1, xp: 0 })),
  };
}
