#!/usr/bin/env node
/**
 * Gera stages.json: 3 acts × 10 stages × 4 difficulties = 120 entries.
 */
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIFFICULTIES = ['normal', 'nightmare', 'hell', 'torment'];
const ACT_THEMES = {
  1: { name: 'Covil Abandonado', elementBias: 'physical' },
  2: { name: 'Pântano Tóxico', elementBias: 'nature' },
  3: { name: 'Abismo', elementBias: 'chaos' },
};

const BOSS_BY_ACT = {
  10: 'boss_act1_guardian',
  20: 'boss_act2_hydra',
  30: 'boss_act3_void_maw',
};

function diffMultiplier(difficulty, key) {
  // HP cresce mais que dano nas dificuldades altas: lutas mais longas sem one-shots.
  const table = {
    normal: { hp: 1, dmg: 1, drop: 1, xp: 1 },
    nightmare: { hp: 1.6, dmg: 1.15, drop: 1.2, xp: 1.25 },
    hell: { hp: 2.4, dmg: 1.3, drop: 1.45, xp: 1.5 },
    torment: { hp: 3.2, dmg: 1.45, drop: 1.8, xp: 2.0 },
  };
  return table[difficulty][key];
}

function splitCount(total) {
  if (total < 6) return [total];
  const waves = total >= 12 ? 4 : total >= 9 ? 3 : 2;
  const base = Math.floor(total / waves);
  const rem = total % waves;
  const parts = [];
  for (let i = 0; i < waves; i++) {
    parts.push(base + (i < rem ? 1 : 0));
  }
  return parts.filter((n) => n > 0);
}

/**
 * Escala monotônica pela ordem global de progressão (0 = 1-1 normal … 119 = 3-10 torment).
 * Assim 2-1 normal fica entre 1-10 normal e 1-1 nightmare, independente do act/difficulty.
 */
function buildEnemyWaves(act, stage, progressionIndex, recommendedLevel, isBoss) {
  const progressionStep = progressionIndex + 1;
  const levelFactor = 1 + (recommendedLevel - 1) * 0.08;
  const dmgLevelFactor = 1 + (recommendedLevel - 1) * 0.042;
  const earlySoftener = Math.min(1, 0.6 + progressionStep * 0.08);
  const hpBase = levelFactor * (0.55 + progressionStep * 0.1) * earlySoftener;
  const dmgBase = dmgLevelFactor * (0.75 + progressionStep * 0.02) * earlySoftener;
  const wavePool = Math.ceil(stage / 2);
  const primaryId = isBoss ? BOSS_BY_ACT[act * 10] : `act${act}_wave_${wavePool}`;
  const secondaryId =
    !isBoss && stage >= 4 ? `act${act}_wave_${Math.max(1, wavePool - 1)}` : null;

  if (isBoss) {
    const waves = [];
    if (stage === 10) {
      waves.push({
        waveIndex: 0,
        enemies: [
          {
            enemyId: `act${act}_wave_${wavePool}`,
            count: 2,
            hpScale: hpBase * 0.85,
            dmgScale: dmgBase * 0.8,
            levelOffset: -2,
          },
          {
            enemyId: `act${act}_wave_${Math.max(1, wavePool - 1)}`,
            count: 1,
            hpScale: hpBase * 0.75,
            dmgScale: dmgBase * 0.75,
            levelOffset: -3,
          },
        ],
      });
    }
    waves.push({
      waveIndex: waves.length,
      enemies: [
        {
          enemyId: primaryId,
          count: 1,
          hpScale: hpBase * 2.5,
          dmgScale: dmgBase * 1.1,
          levelOffset: 1,
        },
      ],
    });
    return waves;
  }

  const totalCount = 4 + stage;
  const parts = splitCount(totalCount);
  const levelOffsets = [-2, -1, 0, 1];

  return parts.map((count, waveIndex) => {
    const enemies = [];
    if (secondaryId && count >= 3) {
      const primaryCount = Math.ceil(count * 0.6);
      const secondaryCount = count - primaryCount;
      enemies.push({
        enemyId: primaryId,
        count: primaryCount,
        hpScale: hpBase,
        dmgScale: dmgBase,
        levelOffset: levelOffsets[waveIndex % levelOffsets.length] ?? 0,
      });
      if (secondaryCount > 0) {
        enemies.push({
          enemyId: secondaryId,
          count: secondaryCount,
          hpScale: hpBase * 0.92,
          dmgScale: dmgBase * 0.9,
          levelOffset: (levelOffsets[waveIndex % levelOffsets.length] ?? 0) - 1,
        });
      }
    } else {
      enemies.push({
        enemyId: primaryId,
        count,
        hpScale: hpBase,
        dmgScale: dmgBase,
        levelOffset: levelOffsets[waveIndex % levelOffsets.length] ?? 0,
      });
    }
    return { waveIndex, enemies };
  });
}

function bossChestId(act, difficulty) {
  if (act === 3 && difficulty === 'torment') return 'chest_boss_act3_torment';
  return `chest_boss_act${act}`;
}

/** Ordem: normal 1-1…3-10, depois nightmare 1-1…3-10, hell, torment. */
function buildProgressionSlots() {
  const slots = [];
  for (const difficulty of DIFFICULTIES) {
    for (let act = 1; act <= 3; act++) {
      for (let stage = 1; stage <= 10; stage++) {
        slots.push({ act, stage, difficulty });
      }
    }
  }
  return slots;
}

const progressionSlots = buildProgressionSlots();
const stages = [];

for (let i = 0; i < progressionSlots.length; i++) {
  const { act, stage, difficulty } = progressionSlots[i];
  const isBoss = stage === 10;
  const theme = ACT_THEMES[act];
  const id = `${act}-${stage}-${difficulty}`;
  const prev = i > 0 ? progressionSlots[i - 1] : null;
  const recommendedLevel = Math.min(100, Math.floor(3 + i * 2.5));
  const dropTableId = `drop_act${act}_s${stage}_${difficulty}`;

  stages.push({
    id,
    act,
    stage,
    difficulty,
    displayName: `${theme.name} ${act}-${stage} (${difficulty})`,
    recommendedLevel,
    enemyWaves: buildEnemyWaves(act, stage, i, recommendedLevel, isBoss),
    dropTableId,
    bossChestId: isBoss ? bossChestId(act, difficulty) : null,
    requiresClear: prev
      ? { act: prev.act, stage: prev.stage, difficulty: prev.difficulty }
      : null,
    portalUnlock: true,
    dropRatePermille: Math.floor(80 + (i + 1) * 8),
  });
}

const out = { version: '0.1.0', count: stages.length, stages };
const path = join(__dirname, '../data/stages.json');
writeFileSync(path, JSON.stringify(out, null, 2));
console.log(`Wrote ${stages.length} stages to ${path}`);
