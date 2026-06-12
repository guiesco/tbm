import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeFinalStat } from '@tbm/combat-engine';
import { createNewSave } from './save.js';
import { spawnEnemies } from './combat-units.js';
import { getStageById } from './stages.js';
import { StageRunner } from './stage-runner.js';

function totalEnemyHp(stageId: string): number {
  const stage = getStageById(stageId);
  assert.ok(stage);
  let total = 0;
  let idx = 0;
  for (const wave of stage.enemyWaves) {
    for (const group of wave.enemies) {
      const units = spawnEnemies(
        group.enemyId,
        group.count,
        group.hpScale,
        group.dmgScale,
        stage.recommendedLevel,
        idx,
        group.levelOffset ?? 0
      );
      idx += group.count;
      for (const u of units) {
        total += computeFinalStat(u.stats, 'maxHp');
      }
    }
  }
  return total;
}

describe('stage difficulty curve', () => {
  it('2-1-normal is harder than 1-10-normal but easier than 1-1-nightmare', () => {
    const s110 = totalEnemyHp('1-10-normal');
    const s21 = totalEnemyHp('2-1-normal');
    const n11 = totalEnemyHp('1-1-nightmare');
    assert.ok(s21 > s110, `2-1 (${s21}) should exceed 1-10 (${s110})`);
    assert.ok(n11 > s21, `1-1 nightmare (${n11}) should exceed 2-1 (${s21})`);
  });
});

describe('wave hp persistence', () => {
  it('keeps player hp between waves in the same stage', () => {
    const save = createNewSave('test');
    const runner = new StageRunner(save, () => {});
    runner.start('1-1-normal');

    const combat = (runner as unknown as { combat: { units: Array<{ team: string; currentHp: number }> } })
      .combat;
    assert.ok(combat);
    const player = combat.units.find((u) => u.team === 'player');
    assert.ok(player);
    player.currentHp = Math.max(1, Math.floor(player.currentHp * 0.05));

    const damagedHp = player.currentHp;
    (runner as unknown as { waveIndex: number }).waveIndex = 1;
    (runner as unknown as { spawnWave: () => void }).spawnWave();

    const nextCombat = (runner as unknown as { combat: { units: Array<{ team: string; currentHp: number }> } })
      .combat;
    const nextPlayer = nextCombat.units.find((u) => u.team === 'player');
    assert.ok(nextPlayer);
    assert.equal(nextPlayer.currentHp, damagedHp);
  });
});
