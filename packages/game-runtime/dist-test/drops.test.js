import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { rollKillDrop, openChest } from './drops.js';
describe('drops', () => {
    it('rollKillDrop with 0 permille gives nothing', async () => {
        const save = createNewSave('test');
        const before = save.currencies.gold;
        const r = await rollKillDrop(save, 'drop_act1_s1_normal', () => 0.5, 0);
        assert.equal(r.gold, 0);
        assert.equal(r.save.currencies.gold, before);
    });
    it('kill drop never adds gear to inventory', async () => {
        let save = createNewSave('test');
        for (let i = 0; i < 50; i++) {
            const r = await rollKillDrop(save, 'drop_act1_s6_normal', () => Math.random(), 1000);
            save = r.save;
        }
        assert.ok(save.inventory.every((i) => i.type !== 'gear'));
    });
    it('openChest grants loot and clears slot', async () => {
        let save = createNewSave('test');
        const slot = save.chestSlots.findIndex((s) => s === null);
        const invBefore = save.inventory.length;
        const goldBefore = save.currencies.gold;
        save = {
            ...save,
            chestSlots: save.chestSlots.map((s, i) => i === slot
                ? { id: 'chest-1', type: 'chest', chestId: 'chest_common' }
                : s),
        };
        const r = await openChest(save, 'chest-1');
        if ('error' in r)
            throw new Error(r.error);
        const gotLoot = r.save.inventory.length > invBefore ||
            r.save.currencies.gold > goldBefore ||
            r.gold > 0 ||
            r.item != null;
        assert.ok(gotLoot);
        assert.ok(r.save.chestSlots[slot] === null);
    });
});
