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
export declare function equipGear(save: import('./types.js').SaveSnapshot, monsterId: string, gearId: string): import('./types.js').SaveSnapshot | {
    error: string;
};
export declare function addMonsterFromContract(save: import('./types.js').SaveSnapshot, payload: {
    speciesId: string;
    geneSeed: string;
    rarity: string;
}): import('./types.js').SaveSnapshot;
export declare function removeContractFromInventory(save: import('./types.js').SaveSnapshot, contractId: string): import('./types.js').SaveSnapshot;
export declare function activateContract(save: import('./types.js').SaveSnapshot, contractId: string): import('./types.js').SaveSnapshot | {
    error: string;
};
export declare function unequipGear(save: import('./types.js').SaveSnapshot, monsterId: string, slot: 'weapon' | 'armor' | 'accessory'): import('./types.js').SaveSnapshot | {
    error: string;
};
export declare function setFormationSlot(save: import('./types.js').SaveSnapshot, slotIndex: number, monsterId: string | null): import('./types.js').SaveSnapshot;
