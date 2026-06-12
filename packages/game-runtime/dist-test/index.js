export * from './types.js';
export * from './save.js';
export * from './progression.js';
export * from './data.js';
export * from './drops.js';
export * from './stages.js';
export * from './covil.js';
export * from './lab.js';
export * from './combat-units.js';
export * from './stage-runner.js';
export * from './sync.js';
export * from './inventory.js';
export * from './offline.js';
export * from './ascension.js';
export * from './gear.js';
export * from './monster-skills.js';
import { canMonsterEquipGear, getGearSlot } from './gear.js';
import { countUnequippedGear, getInventoryLimits, isGearEquipped } from './inventory.js';
import { applyContractAscension, createMonsterFromContract, findMonsterBySpecies, } from './monster-skills.js';
export function equipGear(save, monsterId, gearId) {
    const gear = save.inventory.find((i) => i.id === gearId && i.type === 'gear');
    if (!gear || gear.type !== 'gear')
        return { error: 'invalid_gear' };
    const monster = save.monsters.find((m) => m.instanceId === monsterId);
    if (!monster)
        return { error: 'monster_not_found' };
    if (!canMonsterEquipGear(monster.speciesId, gear)) {
        return { error: 'species_incompatible' };
    }
    if (isGearEquipped(save, gearId)) {
        const owner = save.monsters.find((m) => Object.values(m.gear).includes(gearId));
        if (owner && owner.instanceId !== monsterId) {
            return { error: 'gear_equipped_elsewhere' };
        }
    }
    const slot = getGearSlot(gear);
    const monsters = save.monsters.map((m) => {
        const nextGear = { ...m.gear };
        for (const s of ['weapon', 'armor', 'accessory']) {
            if (nextGear[s] === gearId)
                delete nextGear[s];
        }
        if (m.instanceId === monsterId) {
            nextGear[slot] = gearId;
        }
        return { ...m, gear: nextGear };
    });
    return { ...save, monsters };
}
export function addMonsterFromContract(save, payload) {
    if (findMonsterBySpecies(save, payload.speciesId)) {
        return save;
    }
    return createMonsterFromContract(save, {
        speciesId: payload.speciesId,
        geneSeed: payload.geneSeed,
        rarity: payload.rarity,
    });
}
export function removeContractFromInventory(save, contractId) {
    return {
        ...save,
        inventory: save.inventory.filter((i) => i.id !== contractId),
    };
}
export function activateContract(save, contractId) {
    const contract = save.inventory.find((i) => i.id === contractId && i.type === 'contract');
    if (!contract || contract.type !== 'contract')
        return { error: 'contract_not_found' };
    if (!save.speciesUnlocked.includes(contract.speciesId)) {
        return { error: 'species_locked' };
    }
    const hadMonster = !!findMonsterBySpecies(save, contract.speciesId);
    const next = applyContractAscension(save, {
        speciesId: contract.speciesId,
        geneSeed: contract.geneSeed,
        rarity: contract.rarity,
    });
    if ('error' in next)
        return next;
    return removeContractFromInventory(next, contractId);
}
export function unequipGear(save, monsterId, slot) {
    const monster = save.monsters.find((m) => m.instanceId === monsterId);
    if (!monster?.gear[slot])
        return save;
    const limits = getInventoryLimits(save);
    if (countUnequippedGear(save) >= limits.gearCapacity) {
        return { error: 'inventory_full' };
    }
    const monsters = save.monsters.map((m) => {
        if (m.instanceId !== monsterId)
            return m;
        const gear = { ...m.gear };
        delete gear[slot];
        return { ...m, gear };
    });
    return { ...save, monsters };
}
export function setFormationSlot(save, slotIndex, monsterId) {
    if (slotIndex >= save.formationSlots)
        return save;
    const formation = [...save.formation];
    formation[slotIndex] = monsterId;
    return { ...save, formation };
}
