import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { suggestFusionBatch, fuseItems } from './lab.js';
import type { GearItem } from './types.js';

function makeGears(count: number, rarity: GearItem['rarity']): GearItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `g${i}`,
    type: 'gear' as const,
    slot: 'weapon' as const,
    rarity,
    level: 1,
    stats: { attackDamage: 1 + i },
  }));
}

describe('suggestFusionBatch', () => {
  it('picks 9 commons when lab allows', () => {
    const base = createNewSave('test');
    const save = {
      ...base,
      inventory: makeGears(9, 'common'),
    };
    const r = suggestFusionBatch(save);
    if ('error' in r) throw new Error(r.error);
    assert.equal(r.itemIds.length, 9);
    const fused = fuseItems(save, r.itemIds);
    if ('error' in fused) throw new Error(fused.error);
    const out = fused.inventory.find(
      (i: { type: string; rarity?: string }) =>
        i.type === 'gear' && i.rarity === 'uncommon'
    );
    assert.ok(out);
  });

  it('rejects immortal when lab too low for arcana output', () => {
    const base = createNewSave('test');
    const save = {
      ...base,
      labLevel: 1,
      inventory: makeGears(9, 'immortal'),
    };
    const r = suggestFusionBatch(save);
    assert.ok('error' in r);
    assert.equal(r.error, 'no_fusable_rarity');
  });
});
