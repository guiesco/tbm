import { computeFinalStat } from '../stats.ts';
import { resolveHit, estimateDps } from '../damage.ts';
import { createUnit, tickCombatRound } from '../combat-tick.ts';
import { inRange, distance } from '../combat-ranges.ts';
import { getSkillDef } from '../skills.ts';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error('FAIL:', msg);
  }
}

// Stat stacking: base 10, +5 flat, +0.2 additive => (10+5)*1.2 = 18
const block = {
  modifiers: [
    { stat: 'attackDamage', modType: 'flat', value: 10, source: 'base' },
    { stat: 'attackDamage', modType: 'flat', value: 5, source: 'item' },
    { stat: 'attackDamage', modType: 'additive', value: 0.2, source: 'buff' },
  ],
};
assert(Math.abs(computeFinalStat(block, 'attackDamage') - 18) < 0.001, 'stat stack');

// Armor cap: high armor vs high damage still >= 1 floor via resolveHit
const atk = createUnit('a', 'player', 100, 100);
const def = createUnit('d', 'enemy', 1000, 1, [
  { stat: 'armor', modType: 'flat', value: 9999, source: 'item' },
]);
const hit = resolveHit(
  { attacker: atk, defender: def, baseDamage: 100, element: 'physical', delivery: 'melee', stageLevel: 50 },
  () => 0.99
);
assert(hit.damage >= 1, 'damage floor');

// DPS formula
const dps = estimateDps(10, 2, 0.25, 1.5);
assert(Math.abs(dps - 10 * 2 * (1 + 0.25 * 0.5)) < 0.001, 'dps estimate');

// Range
const melee = createUnit('m', 'player', 100, 10, [], { x: 10, y: 50, delivery: 'melee', attackRange: 12 });
const far = createUnit('f', 'enemy', 100, 10, [], { x: 80, y: 50 });
assert(!inRange(melee, far), 'melee out of range');
assert(distance(10, 50, 80, 50) > 12, 'distance calc');

// Projectile in range at distance
const ranged = createUnit('r', 'player', 100, 10, [], {
  x: 30,
  y: 50,
  delivery: 'projectile',
  attackRange: 55,
});
assert(inRange(ranged, far), 'projectile in range');

// AoE multi-hit via tick
const aoePlayer = createUnit('p', 'player', 200, 50, [], {
  x: 40,
  y: 50,
  delivery: 'aoe',
  attackRange: 35,
  element: 'fire',
});
const e1 = createUnit('e1', 'enemy', 100, 5, [], { x: 55, y: 48 });
const e2 = createUnit('e2', 'enemy', 100, 5, [], { x: 58, y: 52 });
let state = {
  units: [aoePlayer, e1, e2],
  stageLevel: 1,
  tick: 0,
  rngSeed: 99,
  events: [],
  elapsedMs: 0,
};
let totalDmg = 0;
for (let i = 0; i < 40; i++) {
  state = tickCombatRound(state, 100);
  totalDmg += state.events.filter((e) => e.type === 'damage').length;
}
assert(totalDmg >= 1, 'aoe produces damage events');
const hurt = state.units.filter((u) => u.team === 'enemy' && u.currentHp < 100).length;
assert(hurt >= 1, 'aoe hurts enemies');

// Skill catalog
assert(getSkillDef('fireball')?.delivery === 'projectile', 'fireball skill def');

console.log(`Tests: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
