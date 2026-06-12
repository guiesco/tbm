import { migrateSave } from './inventory.js';
function uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
export function createNewSave(steamId) {
    const starterId = uuid();
    const base = {
        steamId,
        saveVersion: 2,
        lastSyncAt: new Date().toISOString(),
        covilRunesUnlocked: [],
        formationSlots: 1,
        formation: [starterId, null, null],
        labLevel: 1,
        labXp: 0,
        clearedStages: [],
        difficultyUnlocked: ['normal'],
        speciesUnlocked: ['bulwark'],
        currencies: { gold: 100 },
        activeStageId: '1-1-normal',
        idleMode: 'repeat',
        lastClearedStageId: '1-1-normal',
        monsters: [
            {
                instanceId: starterId,
                speciesId: 'bulwark',
                level: 1,
                xp: 0,
                gear: {},
                stars: 0,
                skillUpgrades: {},
                activeSkills: [],
            },
        ],
        inventory: [],
        chestSlots: [],
        inventoryLockedIds: [],
        covilStatBonus: 0,
        sessionGold: 0,
        sessionXp: 0,
        ascensionCount: 0,
    };
    return migrateSave(base);
}
export function loadSave(snapshot) {
    return migrateSave(snapshot);
}
export function computeSaveHash(snapshot) {
    const str = JSON.stringify(snapshot);
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h).toString(16).padStart(8, '0');
}
export function mergeSaves(local, remote) {
    if (!local)
        return loadSave(remote ?? createNewSave('local-dev'));
    if (!remote)
        return loadSave(local);
    const localTime = new Date(local.lastSyncAt).getTime();
    const remoteTime = new Date(remote.lastSyncAt).getTime();
    return loadSave(remoteTime >= localTime ? remote : local);
}
export function saveMetadata(snapshot) {
    return {
        covilNodeCount: snapshot.covilRunesUnlocked.length,
        maxMonsterLevel: Math.max(1, ...snapshot.monsters.map((m) => m.level)),
        clearedStageCount: snapshot.clearedStages.length,
    };
}
export function unlockSpecies(save, speciesId, cost) {
    if (save.speciesUnlocked.includes(speciesId)) {
        return { error: 'already_unlocked' };
    }
    if (save.currencies.gold < cost)
        return { error: 'insufficient_gold' };
    return {
        ...save,
        speciesUnlocked: [...save.speciesUnlocked, speciesId],
        currencies: { gold: save.currencies.gold - cost },
    };
}
