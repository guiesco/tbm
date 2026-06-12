import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { suggestFusionBatch, fuseItems, getLabXpProgress, getLabUnlockMilestones, labXpToNextLevel, totalLabXpForLevel, } from './lab.js';
function makeGears(count, rarity) {
    return Array.from({ length: count }, (_, i) => ({
        id: `g${i}`,
        type: 'gear',
        gearType: 'claw',
        rarity,
        itemLevel: 1,
        baseStats: [{ stat: 'attackDamage', modType: 'flat', value: 1 + i, source: 'item' }],
        allowedSpeciesTags: ['heavy', 'melee', 'horn'],
    }));
}
describe('lab xp progress', () => {
    it('computes xp to next level with 1.2 scaling', () => {
        assert.equal(labXpToNextLevel(1), 100);
        assert.equal(labXpToNextLevel(2), 120);
        assert.equal(totalLabXpForLevel(1), 0);
        assert.equal(totalLabXpForLevel(2), 100);
    });
    it('reports progress within current level', () => {
        const p = getLabXpProgress(150, 2);
        assert.equal(p.xpInLevel, 50);
        assert.equal(p.xpToNext, 120);
        assert.ok(p.pct > 40 && p.pct < 42);
    });
    it('lists unlock milestones sorted by level', () => {
        const ms = getLabUnlockMilestones();
        assert.ok(ms.length > 0);
        assert.ok(ms.every((m, i) => i === 0 || m.level >= ms[i - 1].level));
        const lv3 = ms.find((m) => m.level === 3);
        assert.ok(lv3?.items.some((i) => i.id === 'incubate'));
    });
});
describe('suggestFusionBatch', () => {
    it('picks 9 commons when lab allows', () => {
        const base = createNewSave('test');
        const save = {
            ...base,
            inventory: makeGears(9, 'common'),
        };
        const r = suggestFusionBatch(save);
        if ('error' in r)
            throw new Error(r.error);
        assert.equal(r.itemIds.length, 9);
        const fused = fuseItems(save, r.itemIds);
        if ('error' in fused)
            throw new Error(fused.error);
        const out = fused.inventory.find((i) => i.type === 'gear' && i.rarity === 'uncommon');
        assert.ok(out);
        if (out?.type === 'gear') {
            assert.equal(out.gearType, 'claw');
            assert.ok(out.baseStats.some((m) => m.stat === 'attackDamage'));
        }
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
