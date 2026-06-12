import type { StatBlock, StatId, StatModifier } from './types.js';

const SOURCE_ORDER: StatModifier['source'][] = [
  'base',
  'item',
  'attribute',
  'passive',
  'covil',
  'status',
  'buff',
  'environment',
];

export function computeFinalStat(block: StatBlock, statId: StatId): number {
  let base = 0;
  const flat: number[] = [];
  const additive: number[] = [];
  const multiplicative: number[] = [];

  for (const source of SOURCE_ORDER) {
    for (const m of block.modifiers) {
      if (m.stat !== statId || m.source !== source) continue;
      if (m.modType === 'flat' && source === 'base' && m.value > 0 && base === 0) {
        base = m.value;
      } else if (m.modType === 'flat') {
        flat.push(m.value);
      } else if (m.modType === 'additive') {
        additive.push(m.value);
      } else {
        multiplicative.push(m.value);
      }
    }
  }

  const flatSum = flat.reduce((a, b) => a + b, 0);
  const addSum = additive.reduce((a, b) => a + b, 0);
  let result = (base + flatSum) * (1 + addSum);
  for (const mult of multiplicative) {
    result *= 1 + mult;
  }
  return result;
}
