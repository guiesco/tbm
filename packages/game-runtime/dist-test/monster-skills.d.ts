import { type SkillDefinition } from '@tbm/combat-engine';
import type { MonsterInstance, SaveSnapshot, SkillUpgradeKind, SkillUpgradePick, SkillUpgradeState, SpeciesId } from './types.js';
export declare const MAX_STARS: number;
export declare const MAX_SKILL_LEVEL: number;
export interface SkillUpgradeOption {
    kind: SkillUpgradeKind;
    label: string;
    preview: string;
    /** Para auraMod: stat alvo. */
    stat?: string;
}
export declare function normalizeMonster(monster: MonsterInstance): MonsterInstance;
export declare function findMonsterBySpecies(save: SaveSnapshot, speciesId: SpeciesId): MonsterInstance | undefined;
export declare function getActiveSkillSlotCount(save: SaveSnapshot): number;
export declare function getSkillUpgradeBudget(monster: MonsterInstance): number;
export declare function resolveEffectiveSkill(skillId: string, upgradeState?: SkillUpgradeState): SkillDefinition | undefined;
export declare function getAvailableUpgradeOptions(skillId: string, currentState?: SkillUpgradeState): SkillUpgradeOption[];
export declare function skillIdsForMonsterInstance(monster: MonsterInstance, activeSkillSlots: number): string[];
export declare function buildSkillOverrides(monster: MonsterInstance): Record<string, SkillDefinition>;
export declare function upgradeMonsterSkill(save: SaveSnapshot, monsterId: string, skillId: string, pick: SkillUpgradePick): SaveSnapshot | {
    error: string;
};
export declare function setMonsterActiveSkills(save: SaveSnapshot, monsterId: string, skillIds: string[]): SaveSnapshot | {
    error: string;
};
export declare function toggleMonsterActiveSkill(save: SaveSnapshot, monsterId: string, skillId: string): SaveSnapshot | {
    error: string;
};
export declare function createMonsterFromContract(save: SaveSnapshot, payload: {
    speciesId: SpeciesId;
    geneSeed: string;
    rarity: string;
    level?: number;
}): SaveSnapshot;
export declare function bumpMonsterStars(save: SaveSnapshot, speciesId: SpeciesId): SaveSnapshot | {
    error: string;
};
/** Aplica contrato: cria monstro 0★ ou ascende +1★ (por espécie). */
export declare function applyContractAscension(save: SaveSnapshot, contract: {
    speciesId: SpeciesId;
    geneSeed: string;
    rarity: string;
}, options?: {
    level?: number;
}): SaveSnapshot | {
    error: string;
};
export type ContractActivationPreview = 'create' | 'ascend' | 'max_stars';
export declare function getContractActivationPreview(save: SaveSnapshot, speciesId: SpeciesId): ContractActivationPreview;
export declare function migrateMonstersAscension(save: SaveSnapshot): SaveSnapshot;
