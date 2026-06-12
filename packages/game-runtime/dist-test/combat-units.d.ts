import { type CombatUnit } from '@tbm/combat-engine';
import type { SaveSnapshot } from './types.js';
/**
 * Skills do monstro respeitando os slots de skill ativa do Covil:
 * auras/ataques-base entram sempre; skills de cooldown ficam limitadas aos
 * N slots (padrão 1; covil_awakening_1 → 2), priorizando as de maior unlockLevel.
 */
export declare function skillIdsForMonster(speciesId: string, level: number, activeSkillSlots?: number): string[];
/** Multiplicador de stats pela raridade do monstro (contratos Immortal+ valem mais). */
export declare function monsterRarityMultiplier(rarity?: string): number;
export declare function buildPlayerUnits(save: SaveSnapshot): CombatUnit[];
export interface MonsterPreview {
    hp: number;
    atk: number;
    armor: number;
    skills: string[];
}
export declare function getMonsterCombatPreview(save: SaveSnapshot, monsterId: string): MonsterPreview | null;
/** Script do boss (boss-scripts.json); variantes torment usam o script base. */
export declare function getBossScript(archetypeId: string): {
    id: string;
    phases: Array<{
        hpBelow: number;
        skills: string[];
    }>;
} | undefined;
/**
 * Skills ativas do boss para um % de HP: fases com hpBelow >= hpPct
 * acumulam (fase 2 soma novas skills às da fase 1).
 */
export declare function bossSkillsForHp(archetypeId: string, hpPct: number): string[] | null;
export declare function spawnEnemies(enemyId: string, count: number, hpScale: number, dmgScale: number, stageLevel: number, startIndex: number, levelOffset?: number): CombatUnit[];
export declare function playerHpPercent(units: CombatUnit[]): number;
