import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { addChestToSlots, addGearOrMaterial, countGearAndMaterials, getEquippedGearIds, getInventoryLimits, getUnequippedGear, migrateSave, } from './inventory.js';
import { equipGear, unequipGear } from './index.js';
function gear(id) {
    return {
        id,
        type: 'gear',
        slot: 'weapon',
        rarity: 'common',
        level: 1,
        stats: { attackDamage: 3 },
    };
}
describe('inventory', () => {
    it('new save has 4 chest slots', () => {
        const save = createNewSave('test');
        assert.equal(save.chestSlots.length, 4);
        assert.ok(save.chestSlots.every((s) => s === null));
    });
    it('addChestToSlots fills slots', () => {
        let save = createNewSave('test');
        const r = addChestToSlots(save, 'chest_common');
        if ('error' in r)
            throw new Error(r.error);
        save = r.save;
        assert.equal(save.chestSlots.filter(Boolean).length, 1);
    });
    it('chest slots full returns error', () => {
        let save = createNewSave('test');
        for (let i = 0; i < 4; i++) {
            const r = addChestToSlots(save, 'chest_common');
            if ('error' in r)
                break;
            save = r.save;
        }
        const full = addChestToSlots(save, 'chest_common');
        assert.ok('error' in full);
        assert.equal(full.error, 'chest_slots_full');
    });
    it('inventory cap blocks gear', () => {
        let save = createNewSave('test');
        const cap = getInventoryLimits(save).gearMaterialCapacity;
        for (let i = 0; i < cap; i++) {
            const r = addGearOrMaterial(save, gear(`g${i}`));
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const blocked = addGearOrMaterial(save, gear('overflow'));
        assert.ok('error' in blocked);
        assert.equal(blocked.error, 'inventory_full');
        assert.equal(countGearAndMaterials(save), cap);
    });
    it('equipped gear does not occupy inventory slots', () => {
        let save = createNewSave('test');
        const cap = getInventoryLimits(save).gearMaterialCapacity;
        for (let i = 0; i < cap; i++) {
            const r = addGearOrMaterial(save, gear(`g${i}`));
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const blocked = addGearOrMaterial(save, gear('overflow'));
        assert.ok('error' in blocked);
        const monsterId = save.monsters[0]?.instanceId;
        assert.ok(monsterId);
        const equipped = equipGear(save, monsterId, 'g0');
        if ('error' in equipped)
            throw new Error(equipped.error);
        save = equipped;
        assert.ok(getEquippedGearIds(save).has('g0'));
        assert.equal(getUnequippedGear(save).length, cap - 1);
        assert.equal(countGearAndMaterials(save), cap - 1);
        const freed = addGearOrMaterial(save, gear('new_slot'));
        assert.ok(!('error' in freed));
        assert.equal(countGearAndMaterials(freed.save), cap);
    });
    it('unequip blocked when inventory is full', () => {
        let save = createNewSave('test');
        const cap = getInventoryLimits(save).gearMaterialCapacity;
        for (let i = 0; i < cap; i++) {
            const r = addGearOrMaterial(save, gear(`g${i}`));
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const monsterId = save.monsters[0]?.instanceId;
        assert.ok(monsterId);
        const equipped = equipGear(save, monsterId, 'g0');
        if ('error' in equipped)
            throw new Error(equipped.error);
        save = equipped;
        const refill = addGearOrMaterial(save, gear('refill'));
        assert.ok(!('error' in refill));
        save = refill.save;
        assert.equal(countGearAndMaterials(save), cap);
        const blocked = unequipGear(save, monsterId, 'weapon');
        assert.ok('error' in blocked);
        assert.equal(blocked.error, 'inventory_full');
    });
    it('migrates chests from inventory to slots', () => {
        const raw = createNewSave('test');
        const withChest = {
            ...raw,
            inventory: [
                { id: 'c1', type: 'chest', chestId: 'chest_common' },
            ],
            chestSlots: [],
        };
        const migrated = migrateSave(withChest);
        assert.equal(migrated.inventory.length, 0);
        assert.equal(migrated.chestSlots.filter(Boolean).length, 1);
    });
});
