import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createNewSave } from './save.js';
import { activateContract, addContract } from './index.js';
import { migrateSave } from './inventory.js';
import { getAvailableUpgradeOptions, getSkillUpgradeBudget, MAX_STARS, normalizeMonster, resolveEffectiveSkill, setMonsterActiveSkills, skillIdsForMonsterInstance, upgradeMonsterSkill, } from './monster-skills.js';
function contract(id, speciesId = 'bulwark') {
    return {
        id,
        type: 'contract',
        speciesId,
        rarity: 'rare',
        geneSeed: `${id.padEnd(32, '0').slice(0, 32)}`,
    };
}
describe('monster-skills ascension', () => {
    it('first contract creates monster at 0 stars', () => {
        let save = createNewSave('test');
        save = { ...save, monsters: [], formation: [null, null, null], speciesUnlocked: ['bulwark'] };
        const added = addContract(save, contract('c1'));
        assert.ok(!('error' in added));
        const r = activateContract(added.save, 'c1');
        assert.ok(!('error' in r));
        assert.equal(r.monsters.length, 1);
        assert.equal(normalizeMonster(r.monsters[0]).stars, 0);
        assert.equal(getSkillUpgradeBudget(r.monsters[0]), 0);
    });
    it('second contract ascends to 1 star', () => {
        let save = createNewSave('test');
        save = {
            ...save,
            monsters: [],
            formation: [null, null, null],
            speciesUnlocked: ['bulwark'],
        };
        const added1 = addContract(save, contract('c1'));
        assert.ok(!('error' in added1));
        let r = activateContract(added1.save, 'c1');
        assert.ok(!('error' in r));
        const added2 = addContract(r, contract('c2'));
        assert.ok(!('error' in added2));
        r = activateContract(added2.save, 'c2');
        assert.ok(!('error' in r));
        const m = r.monsters.find((x) => x.speciesId === 'bulwark');
        assert.equal(normalizeMonster(m).stars, 1);
        assert.equal(getSkillUpgradeBudget(m), 1);
    });
    it('blocks ascension at max stars', () => {
        let save = createNewSave('test');
        save = {
            ...save,
            monsters: [],
            formation: [null, null, null],
            speciesUnlocked: ['bulwark'],
        };
        for (let i = 0; i <= MAX_STARS; i++) {
            const cid = `c${i}`;
            const added = addContract(save, contract(cid));
            assert.ok(!('error' in added));
            const r = activateContract(added.save, cid);
            if ('error' in r) {
                assert.equal(r.error, 'max_stars');
                break;
            }
            save = r;
        }
        const bulwark = save.monsters.find((m) => m.speciesId === 'bulwark');
        assert.equal(normalizeMonster(bulwark).stars, MAX_STARS);
    });
    it('upgrade spends star budget', () => {
        let save = createNewSave('test');
        save = {
            ...save,
            monsters: [],
            formation: [null, null, null],
            speciesUnlocked: ['bulwark'],
        };
        for (let i = 1; i <= 3; i++) {
            const added = addContract(save, contract(`c${i}`));
            assert.ok(!('error' in added));
            save = activateContract(added.save, `c${i}`);
        }
        const m = save.monsters.find((x) => x.speciesId === 'bulwark');
        assert.equal(normalizeMonster(m).stars, 2);
        save = {
            ...save,
            monsters: save.monsters.map((mon) => mon.instanceId === m.instanceId ? { ...mon, level: 10 } : mon),
        };
        const opts = getAvailableUpgradeOptions('dash_slam');
        assert.ok(opts.length > 0);
        const pick = opts[0];
        const r = upgradeMonsterSkill(save, m.instanceId, 'dash_slam', pick.kind === 'auraMod' && pick.stat
            ? { kind: 'auraMod', stat: pick.stat }
            : { kind: pick.kind });
        assert.ok(!('error' in r));
        const updated = r.monsters.find((x) => x.instanceId === m.instanceId);
        assert.equal(getSkillUpgradeBudget(updated), 1);
        assert.equal(updated.skillUpgrades?.dash_slam?.level, 1);
    });
    it('resolveEffectiveSkill applies damage upgrade', () => {
        const base = resolveEffectiveSkill('dash_slam');
        const upgraded = resolveEffectiveSkill('dash_slam', {
            level: 2,
            picks: [{ kind: 'damageMultiplier' }, { kind: 'damageMultiplier' }],
        });
        assert.ok(base && upgraded);
        assert.ok(upgraded.damageMultiplier > base.damageMultiplier);
    });
    it('active skill loadout respects slot count', () => {
        let save = createNewSave('test');
        const m = save.monsters[0];
        save = {
            ...save,
            monsters: [{ ...normalizeMonster(m), level: 30 }],
        };
        const r = setMonsterActiveSkills(save, m.instanceId, ['dash_slam', 'vengeance_strike']);
        assert.ok(!('error' in r));
        const ids = skillIdsForMonsterInstance(r.monsters.find((x) => x.instanceId === m.instanceId), 2);
        assert.ok(ids.includes('dash_slam'));
        assert.ok(ids.includes('vengeance_strike'));
    });
    it('migration merges duplicate species into stars', () => {
        let save = createNewSave('test');
        save = {
            ...save,
            saveVersion: 1,
            monsters: [
                {
                    instanceId: 'a',
                    speciesId: 'bulwark',
                    level: 10,
                    xp: 0,
                    gear: {},
                    stars: 0,
                    skillUpgrades: {},
                    activeSkills: [],
                },
                {
                    instanceId: 'b',
                    speciesId: 'bulwark',
                    level: 5,
                    xp: 0,
                    gear: {},
                    stars: 0,
                    skillUpgrades: {},
                    activeSkills: [],
                },
            ],
            formation: ['a', null, null],
        };
        const migrated = migrateSave(save);
        assert.equal(migrated.monsters.length, 1);
        assert.equal(normalizeMonster(migrated.monsters[0]).stars, 1);
        assert.equal(migrated.saveVersion, 2);
    });
});
