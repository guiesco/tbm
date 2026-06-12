#!/usr/bin/env node
/**
 * Simulação de balanceamento — roda combates reais via StageRunner e imprime:
 *   1. TTK / gold/h / xp/h por stage representativo (time de referência)
 *   2. Kills necessários por level (curva XP vs xpPerKill)
 *   3. Custo acumulado do Covil vs gold ganho estimado
 *
 * Uso: npm run build && node scripts/simulate-balance.mjs
 */
import {
  StageRunner,
  createNewSave,
  getStageById,
  stagesData,
  covilData,
  xpTable,
  balanceConfig,
  totalXpForLevel,
  xpToLevel,
  createGearItem,
  getGearSlot,
} from '../dist/index.js';

const SLOT_GEAR_TYPE = {
  weapon: {
    bulwark: 'claw',
    sporeling: 'tome',
    emberling: 'orb',
    stingwing: 'stinger',
    trapjaw: 'trap_core',
    ragehorn: 'fang',
  },
  armor: {
    bulwark: 'carapace',
    sporeling: 'gloves',
    emberling: 'hide',
    stingwing: 'bracer',
    trapjaw: 'hide',
    ragehorn: 'hide',
  },
  accessory: {
    bulwark: 'amulet',
    sporeling: 'nest_charm',
    emberling: 'ring',
    stingwing: 'earring',
    trapjaw: 'amulet',
    ragehorn: 'relic',
  },
};

const TICK_MS = 50;
const MAX_SIM_MS = 15 * 60 * 1000; // 15 min simulados por stage

function makeRng(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

/** Time de referência calibrado pelo progresso esperado no stage. */
function makeReferenceSave(stageId) {
  const stage = getStageById(stageId);
  if (!stage) throw new Error(`stage ${stageId} não existe`);
  const globalStage = (stage.act - 1) * 10 + stage.stage;
  const level = stage.recommendedLevel;
  const rng = makeRng(globalStage * 7919);

  const save = createNewSave('sim');
  const speciesByPhase =
    globalStage <= 4
      ? ['bulwark']
      : globalStage <= 12
        ? ['bulwark', 'stingwing']
        : ['bulwark', 'stingwing', 'sporeling'];

  // Gear/Covil de referência condizente com o ponto da progressão:
  // dificuldades altas pressupõem build de endgame.
  const gearRarity =
    stage.difficulty === 'torment'
      ? 'arcana'
      : stage.difficulty === 'hell'
        ? 'immortal'
        : stage.difficulty === 'nightmare'
          ? 'legendary'
          : stage.act >= 3
            ? 'legendary'
            : stage.act === 2
              ? 'rare'
              : 'uncommon';
  const covilBonus =
    stage.difficulty === 'torment' || stage.difficulty === 'hell'
      ? 0.5
      : Math.min(0.5, globalStage * 0.015);

  save.monsters = speciesByPhase.map((sp, i) => ({
    instanceId: `sim_${sp}`,
    speciesId: sp,
    level,
    xp: 0,
    gear: {},
  }));
  save.formationSlots = speciesByPhase.length;
  save.formation = [
    save.monsters[0]?.instanceId ?? null,
    save.monsters[1]?.instanceId ?? null,
    save.monsters[2]?.instanceId ?? null,
  ];

  // Gear de referência: 3 peças por monstro com level ~ recommendedLevel.
  for (const m of save.monsters) {
    for (const slot of ['weapon', 'armor', 'accessory']) {
      const gearType = SLOT_GEAR_TYPE[slot][m.speciesId] ?? 'claw';
      const item = createGearItem({
        id: `gear_${m.instanceId}_${slot}`,
        rarity: gearRarity,
        itemLevel: level,
        gearType,
        rng,
      });
      save.inventory.push(item);
      m.gear[getGearSlot(item)] = item.id;
    }
  }

  save.covilStatBonus = covilBonus;
  save.activeStageId = stageId;
  save.idleMode = 'repeat';
  return save;
}

function teamXpTotal(save) {
  let total = 0;
  for (const m of save.monsters) {
    total += totalXpForLevel(m.level) + m.xp;
  }
  return total;
}

async function simulateStage(stageId) {
  let save = makeReferenceSave(stageId);
  const runner = new StageRunner(save, (s) => {
    save = s;
  });
  const startGold = save.currencies.gold;
  const startXp = teamXpTotal(save);
  runner.start(stageId);

  let elapsed = 0;
  let defeats = 0;
  let lastEvent = '';
  while (elapsed < MAX_SIM_MS) {
    await runner.tick(TICK_MS);
    elapsed += TICK_MS;
    const view = runner.getView();
    if (view.lastEvent && view.lastEvent !== lastEvent) {
      lastEvent = view.lastEvent;
      if (lastEvent.startsWith('Derrota')) defeats++;
    }
    if (view.phase === 'stage_clear') break;
  }

  const finalSave = runner.getSave();
  const cleared = runner.getView().phase === 'stage_clear';
  const goldGained = finalSave.currencies.gold - startGold;
  const xpGained = teamXpTotal(finalSave) - startXp;
  const hours = elapsed / 3_600_000;
  return {
    stageId,
    cleared,
    defeats,
    ttkSec: +(elapsed / 1000).toFixed(1),
    goldGained,
    goldPerHour: Math.round(goldGained / hours),
    xpPerHour: Math.round(xpGained / hours),
  };
}

function printStageTable(results) {
  console.log('\n=== Simulação de stages (time de referência no recommendedLevel) ===');
  const pad = (v, n) => String(v).padStart(n);
  console.log(
    'stage'.padEnd(16) +
      pad('clear', 6) +
      pad('TTK(s)', 8) +
      pad('mortes', 8) +
      pad('gold', 8) +
      pad('gold/h', 10) +
      pad('xp/h', 12)
  );
  for (const r of results) {
    console.log(
      r.stageId.padEnd(16) +
        pad(r.cleared ? 'sim' : 'NÃO', 6) +
        pad(r.ttkSec, 8) +
        pad(r.defeats, 8) +
        pad(r.goldGained, 8) +
        pad(r.goldPerHour, 10) +
        pad(r.xpPerHour, 12)
    );
  }
}

function printKillsPerLevel() {
  console.log('\n=== Kills por level (stage normal com recommendedLevel ≈ level) ===');
  const normals = stagesData.stages.filter((s) => s.difficulty === 'normal');
  const sample = [2, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
  const pad = (v, n) => String(v).padStart(n);
  console.log('level'.padEnd(7) + pad('xpToNext', 14) + pad('xp/kill', 10) + pad('kills', 10) + '  stage ref');
  for (const level of sample) {
    const stage =
      normals.find((s) => s.recommendedLevel >= level) ?? normals[normals.length - 1];
    const xpPerKill =
      balanceConfig.xpPerKillBase +
      Math.floor(stage.recommendedLevel * balanceConfig.xpPerKillPerStageLevel);
    const need = xpToLevel(level);
    console.log(
      String(level).padEnd(7) +
        pad(need.toLocaleString('en'), 14) +
        pad(xpPerKill, 10) +
        pad(Math.ceil(need / xpPerKill).toLocaleString('en'), 10) +
        `  ${stage.id}`
    );
  }
  const total = xpTable.levels[xpTable.levels.length - 1].xpTotal;
  console.log(`XP total até o level ${xpTable.maxLevel}: ${total.toLocaleString('en')}`);
}

function printCovilCurve() {
  console.log('\n=== Covil: custo acumulado ===');
  const sorted = [...covilData.nodes].sort((a, b) => a.goldCost - b.goldCost);
  let cum = 0;
  const checkpoints = [10, 25, 50, 100, 150, 197];
  let idx = 0;
  for (let i = 0; i < sorted.length; i++) {
    cum += sorted[i].goldCost;
    if (i + 1 === checkpoints[idx]) {
      console.log(
        `${String(i + 1).padStart(3)} nós: ${cum.toLocaleString('en').padStart(12)} gold acumulado`
      );
      idx++;
    }
  }
  const statAll = covilData.nodes
    .filter((n) => n.effect.type === 'stat_all')
    .reduce((s, n) => s + (n.effect.value ?? 0), 0);
  console.log(
    `Soma stat_all da árvore completa: ${statAll.toFixed(3)} ` +
      `(bônus real: ${(statAll * balanceConfig.covilStatMultiplier * 100).toFixed(1)}% nos stats)`
  );
}

const SAMPLE_STAGES = [
  '1-1-normal',
  '1-3-normal',
  '1-5-normal',
  '1-10-normal',
  '2-3-normal',
  '2-10-normal',
  '3-5-normal',
  '3-10-normal',
  '1-5-nightmare',
  '2-5-hell',
  '3-10-torment',
];

const results = [];
for (const id of SAMPLE_STAGES) {
  results.push(await simulateStage(id));
}
printStageTable(results);
printKillsPerLevel();
printCovilCurve();
