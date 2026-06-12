#!/usr/bin/env node
/** Gera covil-tree.json com 197 nós */
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const nodes = [];
let id = 0;

function add(node) {
  nodes.push({ nodeId: node.nodeId, ...node });
}

// Raiz (17) — todos os nós war melhoram a eficiência offline (fração: 0.06 = +6%).
add({ nodeId: 'covil_war_1', branchId: 'center_war', goldCost: 100, effect: { type: 'unlock_branch' }, requires: [] });
for (let i = 2; i <= 17; i++) {
  add({
    nodeId: `covil_war_${i}`,
    branchId: 'center_war',
    goldCost: 100 + i * 400,
    effect: { type: 'offline_reward_percent', value: 0.06, stat: i % 2 === 0 ? 'gold' : 'xp' },
    requires: [`covil_war_${i - 1}`],
  });
}

// South command (18)
// Valores de stat_all são frações diretas (covilStatMultiplier = 1.0 no runtime):
// 0.01 = +1% HP/ATK. A árvore completa soma ~+55%.
add({ nodeId: 'covil_growth_1', branchId: 'south_expansion', goldCost: 200, effect: { type: 'stat_all', stat: 'maxHp', value: 0.01 }, requires: ['covil_war_1'] });
add({ nodeId: 'covil_command_1', branchId: 'south_command', goldCost: 2500, effect: { type: 'formation_slot', value: 2 }, requires: ['covil_growth_1'] });
for (let i = 2; i <= 10; i++) {
  add({
    nodeId: `covil_command_${i}`,
    branchId: 'south_command',
    goldCost: 3000 + i * 1500,
    effect: { type: 'stat_all', stat: 'attackDamage', value: 0.015 + i * 0.002 },
    requires: [i === 2 ? 'covil_command_1' : `covil_command_${i - 1}`],
  });
}
add({ nodeId: 'covil_expansion_1', branchId: 'south_expansion', goldCost: 8000, effect: { type: 'stat_all', stat: 'armor', value: 0.02 }, requires: ['covil_command_5'] });
add({ nodeId: 'covil_expansion_2', branchId: 'south_expansion', goldCost: 18000, effect: { type: 'stat_all', stat: 'movementSpeed', value: 0.015 }, requires: ['covil_expansion_1'] });
// Slot 3: marco grande mas alcançável em meados do Act 2 (antes: 150k, salto 60×).
add({ nodeId: 'covil_command_slot3', branchId: 'south_command', goldCost: 40000, effect: { type: 'formation_slot', value: 3 }, requires: ['covil_expansion_2'] });
for (let i = 11; i <= 18; i++) {
  add({
    nodeId: `covil_command_${i}`,
    branchId: 'south_command',
    goldCost: 5000 + i * 2000,
    effect: { type: 'stat_all', stat: i % 2 ? 'attackSpeed' : 'castSpeed', value: 0.015 },
    requires: [i === 11 ? 'covil_command_slot3' : `covil_command_${i - 1}`],
  });
}

// Awakening path
add({ nodeId: 'covil_awakening_1', branchId: 'south_command', goldCost: 30000, effect: { type: 'active_skill_slot', value: 2 }, requires: ['covil_command_7'] });

const branches = [
  { branchId: 'northwest_gold', prefix: 'covil_gold', stat: 'gold', effects: ['gold_per_kill', 'gold_boss', 'recycle_gold_bonus'] },
  { branchId: 'northeast_chest', prefix: 'covil_chest', stat: 'drop', effects: ['chest_drop_chance', 'chest_stack'] },
  { branchId: 'southwest_xp', prefix: 'covil_xp', stat: 'xp', effects: ['monster_xp', 'recycle_xp_bonus'] },
  { branchId: 'southeast_combat', prefix: 'covil_combat', stat: 'combat', effects: ['attack', 'armor', 'speed'] },
  { branchId: 'north_stash', prefix: 'covil_stash', stat: 'stash', effects: ['chest_drop_chance', 'stash_page', 'chest_drop_chance', 'chest_stack'] },
];

const TARGET = 197;
for (const b of branches) {
  const need = b.branchId === 'north_stash' ? 28 : 32;
  for (let i = 1; i <= need && nodes.length < TARGET; i++) {
    const req = i === 1 ? ['covil_war_2'] : [`${b.prefix}_${i - 1}`];
    let effect;
    if (b.branchId === 'north_stash' && i === 20) {
      effect = { type: 'auto_open_chest', chestType: 'common', cooldownSec: 300 };
    } else if (b.branchId === 'north_stash' && i === 21) {
      effect = { type: 'auto_open_chest', chestType: 'boss', cooldownSec: 600 };
    } else {
      effect = { type: b.effects[i % b.effects.length], value: 0.01 + (i % 5) * 0.005 };
    }
    // Custos crescem suavemente do early (~2k) ao deep branch (~30k).
    add({
      nodeId: `${b.prefix}_${i}`,
      branchId: b.branchId,
      goldCost: 1500 + i * 800 + (b.branchId === 'northwest_gold' ? i * 200 : 0),
      effect,
      requires: req,
    });
  }
}

// Pad to exactly 197 if needed — nós endgame de poder bruto.
while (nodes.length < 197) {
  const n = nodes.length + 1;
  add({
    nodeId: `covil_pad_${n}`,
    branchId: 'center_war',
    goldCost: 40000 + n * 800,
    effect: { type: 'stat_all', stat: 'allStats', value: 0.005 },
    requires: ['covil_war_3'],
  });
}

const trimmed = nodes.slice(0, 197);
const out = { version: '0.1.0', nodeCount: trimmed.length, nodes: trimmed };
writeFileSync(join(__dirname, '../data/covil-tree.json'), JSON.stringify(out, null, 2));
console.log(`Wrote ${trimmed.length} covil nodes`);
