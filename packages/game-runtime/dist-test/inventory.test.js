import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { addChestToSlots, addContract, addGearOrMaterial, countContracts, countMaterials, countUnequippedGear, getEquippedGearIds, getInventoryLimits, getUnequippedGear, isInventoryItemNew, migrateSave, } from './inventory.js';
import { equipGear, unequipGear } from './index.js';
function gear(id, gearType = 'claw') {
    return {
        id,
        type: 'gear',
        gearType,
        rarity: 'common',
        itemLevel: 1,
        baseStats: [{ stat: 'attackDamage', modType: 'flat', value: 3, source: 'item' }],
        allowedSpeciesTags: ['heavy', 'melee', 'horn'],
    };
}
function material(id, key = 'slime_gel') {
    return {
        id,
        type: 'material',
        materialKey: key,
        rarity: 'common',
        count: 1,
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
    it('gear cap blocks only gear, not materials', () => {
        let save = createNewSave('test');
        const gearCap = getInventoryLimits(save).gearCapacity;
        for (let i = 0; i < gearCap; i++) {
            const r = addGearOrMaterial(save, gear(`g${i}`));
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const blockedGear = addGearOrMaterial(save, gear('overflow'));
        assert.ok('error' in blockedGear);
        assert.equal(blockedGear.error, 'inventory_full');
        const addedMaterial = addGearOrMaterial(save, material('m1'));
        assert.ok(!('error' in addedMaterial));
        assert.equal(countUnequippedGear(save), gearCap);
        assert.equal(countMaterials(addedMaterial.save), 1);
    });
    it('material cap is independent from gear', () => {
        let save = createNewSave('test');
        const materialCap = getInventoryLimits(save).materialCapacity;
        for (let i = 0; i < materialCap; i++) {
            const r = addGearOrMaterial(save, material(`m${i}`));
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const blocked = addGearOrMaterial(save, material('overflow'));
        assert.ok('error' in blocked);
        assert.equal(blocked.error, 'material_inventory_full');
        const addedGear = addGearOrMaterial(save, gear('g1'));
        assert.ok(!('error' in addedGear));
        assert.equal(countMaterials(save), materialCap);
        assert.equal(countUnequippedGear(addedGear.save), 1);
    });
    it('contract cap blocks overflow', () => {
        let save = createNewSave('test');
        const contractCap = getInventoryLimits(save).contractCapacity;
        for (let i = 0; i < contractCap; i++) {
            const r = addContract(save, {
                id: `c${i}`,
                type: 'contract',
                speciesId: 'bulwark',
                rarity: 'immortal',
                geneSeed: `seed${i}`,
            });
            if ('error' in r)
                throw new Error(r.error);
            save = r.save;
        }
        const blocked = addContract(save, {
            id: 'overflow',
            type: 'contract',
            speciesId: 'bulwark',
            rarity: 'immortal',
            geneSeed: 'seed_overflow',
        });
        assert.ok('error' in blocked);
        assert.equal(blocked.error, 'contract_inventory_full');
        assert.equal(countContracts(save), contractCap);
    });
    it('equipped gear does not occupy inventory slots', () => {
        let save = createNewSave('test');
        const cap = getInventoryLimits(save).gearCapacity;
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
        assert.equal(countUnequippedGear(save), cap - 1);
        const freed = addGearOrMaterial(save, gear('new_slot'));
        assert.ok(!('error' in freed));
        assert.equal(countUnequippedGear(freed.save), cap);
    });
    it('unequip blocked when gear inventory is full', () => {
        let save = createNewSave('test');
        const cap = getInventoryLimits(save).gearCapacity;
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
        assert.equal(countUnequippedGear(save), cap);
        const blocked = unequipGear(save, monsterId, 'weapon');
        assert.ok('error' in blocked);
        assert.equal(blocked.error, 'inventory_full');
    });
    it('marks newly added items until cleared', () => {
        let save = createNewSave('test');
        const added = addGearOrMaterial(save, gear('g1'));
        if ('error' in added)
            throw new Error(added.error);
        save = added.save;
        assert.ok(isInventoryItemNew(save, 'g1'));
        const addedMat = addGearOrMaterial(save, material('m1'));
        if ('error' in addedMat)
            throw new Error(addedMat.error);
        save = addedMat.save;
        assert.ok(isInventoryItemNew(save, 'm1'));
        assert.equal(save.inventoryNewIds?.length, 2);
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
    it('migrates legacy gear format to schema', () => {
        const raw = createNewSave('test');
        const withLegacy = {
            ...raw,
            inventory: [
                {
                    id: 'legacy-armor',
                    type: 'gear',
                    slot: 'armor',
                    rarity: 'common',
                    level: 5,
                    stats: { attackDamage: 10 },
                },
            ],
        };
        const migrated = migrateSave(withLegacy);
        const item = migrated.inventory[0];
        assert.equal(item.type, 'gear');
        if (item.type !== 'gear')
            return;
        assert.equal(item.gearType, 'shell');
        assert.equal(item.itemLevel, 5);
        assert.ok(item.baseStats.some((m) => m.stat === 'armor'));
        assert.ok(item.baseStats.some((m) => m.stat === 'maxHp'));
        assert.equal(item.baseStats.find((m) => m.stat === 'attackDamage'), undefined);
    });
});
