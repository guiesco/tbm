import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canMonsterEquipGear, createGearItem, flattenGearStats, getGearSlot, rollGearBaseStats, } from './gear.js';
import { equipGear } from './index.js';
import { createNewSave } from './save.js';
import { addGearOrMaterial } from './inventory.js';
describe('gear stats by type', () => {
    it('weapons roll only attackDamage', () => {
        const stats = rollGearBaseStats('claw', 10, 'rare', () => 0.5);
        const flat = flattenGearStats({ baseStats: stats });
        assert.ok((flat.attackDamage ?? 0) > 0);
        assert.equal(flat.maxHp, undefined);
        assert.equal(flat.armor, undefined);
    });
    it('armor rolls armor and maxHp', () => {
        const stats = rollGearBaseStats('shell', 10, 'rare', () => 0.5);
        const flat = flattenGearStats({ baseStats: stats });
        assert.ok((flat.armor ?? 0) > 0);
        assert.ok((flat.maxHp ?? 0) > 0);
        assert.equal(flat.attackDamage, undefined);
    });
    it('createGearItem assigns gearType and slot consistently', () => {
        const item = createGearItem({
            rarity: 'common',
            itemLevel: 3,
            gearType: 'carapace',
            rng: () => 0.1,
        });
        assert.equal(item.gearType, 'carapace');
        assert.equal(getGearSlot(item), 'armor');
        assert.ok(item.allowedSpeciesTags?.includes('carapace'));
    });
});
describe('species gear compatibility', () => {
    it('bulwark can equip carapace but not orb', () => {
        const carapace = createGearItem({
            rarity: 'common',
            itemLevel: 1,
            gearType: 'carapace',
            rng: () => 0.5,
        });
        const orb = createGearItem({
            rarity: 'common',
            itemLevel: 1,
            gearType: 'orb',
            rng: () => 0.5,
        });
        assert.ok(canMonsterEquipGear('bulwark', carapace));
        assert.equal(canMonsterEquipGear('bulwark', orb), false);
    });
    it('any species can equip universal accessories', () => {
        const ring = createGearItem({
            rarity: 'common',
            itemLevel: 1,
            gearType: 'ring',
            rng: () => 0.5,
        });
        assert.ok(canMonsterEquipGear('bulwark', ring));
        assert.ok(canMonsterEquipGear('emberling', ring));
    });
    it('equipGear blocks incompatible species', () => {
        let save = createNewSave('test');
        const orb = createGearItem({
            rarity: 'common',
            itemLevel: 1,
            gearType: 'orb',
            rng: () => 0.5,
        });
        const added = addGearOrMaterial(save, orb);
        if ('error' in added)
            throw new Error(added.error);
        save = added.save;
        const monsterId = save.monsters[0].instanceId;
        const result = equipGear(save, monsterId, orb.id);
        assert.ok('error' in result);
        assert.equal(result.error, 'species_incompatible');
    });
});
