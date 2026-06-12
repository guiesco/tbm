import { createUnit, computeFinalStat, getAuraMods, getSkillDef, rangeForDelivery, formationY, } from '@tbm/combat-engine';
import { bossScripts, enemiesData, speciesData, balanceConfig } from './data.js';
import { ascensionStatMultiplier } from './ascension.js';
import { getCovilBonuses } from './covil.js';
import { RARITY_ORDER } from './progression.js';
function getSpecies(speciesId) {
    return speciesData.species.find((s) => s.id === speciesId);
}
function getEnemyArchetype(enemyId) {
    return enemiesData.archetypes.find((e) => e.id === enemyId);
}
/**
 * Skills do monstro respeitando os slots de skill ativa do Covil:
 * auras/ataques-base entram sempre; skills de cooldown ficam limitadas aos
 * N slots (padrão 1; covil_awakening_1 → 2), priorizando as de maior unlockLevel.
 */
export function skillIdsForMonster(speciesId, level, activeSkillSlots = 1) {
    const species = getSpecies(speciesId);
    if (!species?.skills)
        return [];
    const unlocked = species.skills.filter((s) => s.unlockLevel <= level);
    const passive = [];
    const active = [];
    for (const s of unlocked) {
        const def = getSkillDef(s.id);
        if (def && def.cooldownSec > 0) {
            active.push({ id: s.id, unlockLevel: s.unlockLevel });
        }
        else {
            passive.push(s.id);
        }
    }
    active.sort((a, b) => b.unlockLevel - a.unlockLevel);
    return [...passive, ...active.slice(0, Math.max(1, activeSkillSlots)).map((s) => s.id)];
}
/** Multiplicador de stats pela raridade do monstro (contratos Immortal+ valem mais). */
export function monsterRarityMultiplier(rarity) {
    if (!rarity)
        return 1;
    const tier = RARITY_ORDER.indexOf(rarity);
    if (tier <= 0)
        return 1;
    return 1 + tier * balanceConfig.monsterRarityStatBonusPerTier;
}
export function buildPlayerUnits(save) {
    const units = [];
    const covilBonuses = getCovilBonuses(save);
    let pos = 0;
    for (const slotId of save.formation) {
        if (!slotId)
            continue;
        const monster = save.monsters.find((m) => m.instanceId === slotId);
        if (!monster)
            continue;
        const species = getSpecies(monster.speciesId);
        if (!species)
            continue;
        const levelScale = 1 + (monster.level - 1) * balanceConfig.levelScalePerLevel;
        const covil = save.covilStatBonus * balanceConfig.covilStatMultiplier;
        const rarityMult = monsterRarityMultiplier(monster.rarity);
        const ascMult = ascensionStatMultiplier(save);
        const baseHp = Math.floor((species.baseStats.maxHp ?? 100) * levelScale * (1 + covil) * rarityMult * ascMult);
        const baseAtk = Math.floor((species.baseStats.attackDamage ?? 10) * levelScale * (1 + covil) * rarityMult * ascMult);
        const delivery = (species.baseDelivery ?? 'melee');
        const element = (species.element ?? 'physical');
        const moveSpeed = (species.baseStats.movementSpeed ?? 1) * 16;
        const extraMods = [
            {
                stat: 'attackSpeed',
                modType: 'flat',
                value: species.baseStats.attackSpeed ?? 1,
                source: 'base',
            },
            {
                stat: 'armor',
                modType: 'flat',
                value: species.baseStats.armor ?? 0,
                source: 'base',
            },
        ];
        // Branch SE do Covil: bônus aditivos de combate.
        if (covilBonuses.attackPercent > 0) {
            extraMods.push({
                stat: 'attackDamage',
                modType: 'additive',
                value: covilBonuses.attackPercent,
                source: 'covil',
            });
        }
        if (covilBonuses.armorPercent > 0) {
            extraMods.push({
                stat: 'armor',
                modType: 'additive',
                value: covilBonuses.armorPercent,
                source: 'covil',
            });
        }
        if (covilBonuses.speedPercent > 0) {
            extraMods.push({
                stat: 'attackSpeed',
                modType: 'additive',
                value: covilBonuses.speedPercent,
                source: 'covil',
            });
        }
        const skillIds = skillIdsForMonster(monster.speciesId, monster.level, covilBonuses.activeSkillSlots);
        for (const sid of skillIds) {
            for (const aura of getAuraMods(sid)) {
                extraMods.push({ ...aura, source: 'passive' });
            }
        }
        for (const gearId of Object.values(monster.gear)) {
            if (!gearId)
                continue;
            const gear = save.inventory.find((i) => i.id === gearId && i.type === 'gear');
            if (gear && gear.type === 'gear') {
                if (gear.stats.attackDamage) {
                    extraMods.push({
                        stat: 'attackDamage',
                        modType: 'flat',
                        value: gear.stats.attackDamage,
                        source: 'item',
                    });
                }
                if (gear.stats.maxHp) {
                    extraMods.push({
                        stat: 'maxHp',
                        modType: 'flat',
                        value: gear.stats.maxHp,
                        source: 'item',
                    });
                }
                if (gear.stats.armor) {
                    extraMods.push({
                        stat: 'armor',
                        modType: 'flat',
                        value: gear.stats.armor,
                        source: 'item',
                    });
                }
            }
        }
        const u = createUnit(monster.instanceId, 'player', baseHp, baseAtk, extraMods, {
            formationSlot: pos,
            x: 10 + pos * 5,
            y: formationY(pos),
            element,
            delivery,
            attackRange: rangeForDelivery(delivery),
            displayName: species.name,
            visualId: monster.speciesId,
            speciesId: monster.speciesId,
            level: monster.level,
            skillIds,
            moveSpeed,
        });
        units.push(u);
        pos++;
    }
    return units;
}
export function getMonsterCombatPreview(save, monsterId) {
    const monster = save.monsters.find((m) => m.instanceId === monsterId);
    if (!monster)
        return null;
    const species = getSpecies(monster.speciesId);
    if (!species)
        return null;
    const levelScale = 1 + (monster.level - 1) * balanceConfig.levelScalePerLevel;
    const covil = save.covilStatBonus * balanceConfig.covilStatMultiplier;
    const rarityMult = monsterRarityMultiplier(monster.rarity);
    const ascMult = ascensionStatMultiplier(save);
    const hp = Math.floor((species.baseStats.maxHp ?? 100) * levelScale * (1 + covil) * rarityMult * ascMult);
    const atk = Math.floor((species.baseStats.attackDamage ?? 10) * levelScale * (1 + covil) * rarityMult * ascMult);
    let armor = species.baseStats.armor ?? 0;
    for (const gearId of Object.values(monster.gear)) {
        if (!gearId)
            continue;
        const gear = save.inventory.find((i) => i.id === gearId && i.type === 'gear');
        if (gear && gear.type === 'gear') {
            armor += gear.stats.armor ?? 0;
        }
    }
    const skills = skillIdsForMonster(monster.speciesId, monster.level, getCovilBonuses(save).activeSkillSlots);
    return { hp, atk, armor, skills };
}
/** Script do boss (boss-scripts.json); variantes torment usam o script base. */
export function getBossScript(archetypeId) {
    const baseId = archetypeId.replace(/_torment$/, '');
    return bossScripts.bosses.find((b) => b.id === baseId);
}
/**
 * Skills ativas do boss para um % de HP: fases com hpBelow >= hpPct
 * acumulam (fase 2 soma novas skills às da fase 1).
 */
export function bossSkillsForHp(archetypeId, hpPct) {
    const script = getBossScript(archetypeId);
    if (!script)
        return null;
    const skills = [];
    for (const phase of script.phases) {
        if (hpPct <= phase.hpBelow) {
            for (const s of phase.skills) {
                if (!skills.includes(s))
                    skills.push(s);
            }
        }
    }
    return skills;
}
export function spawnEnemies(enemyId, count, hpScale, dmgScale, stageLevel, startIndex, levelOffset = 0) {
    const arch = getEnemyArchetype(enemyId);
    const act = arch?.act ?? 1;
    const unitLevel = Math.max(1, Math.min(100, stageLevel + levelOffset));
    const levelFactor = 1 + (unitLevel - stageLevel) * 0.04;
    const baseHp = Math.floor((30 + act * 25) * hpScale * levelFactor);
    const baseAtk = Math.floor((5 + act * 4) * dmgScale * levelFactor);
    const delivery = (arch?.delivery ?? 'melee');
    const element = (arch?.element ?? 'physical');
    // Bosses começam com as skills da fase 1 do script; mobs usam as do arquétipo.
    const skillIds = arch?.isBoss
        ? (bossSkillsForHp(enemyId, 1) ?? [])
        : (arch?.skills ?? []);
    const units = [];
    for (let i = 0; i < count; i++) {
        const slot = i % 3;
        const u = createUnit(`enemy_${startIndex + i}`, 'enemy', baseHp, baseAtk, [], {
            formationSlot: slot,
            x: 88 - slot * 5 - Math.floor(i / 3) * 3,
            y: formationY(slot) + (i % 2 === 0 ? 0 : 6),
            element,
            delivery,
            attackRange: rangeForDelivery(delivery),
            displayName: arch?.name ?? enemyId,
            visualId: enemyId,
            enemyArchetypeId: enemyId,
            isBoss: arch?.isBoss,
            moveSpeed: arch?.isBoss ? 10 : 14,
            level: unitLevel,
            skillIds: [...skillIds],
        });
        units.push(u);
    }
    return units;
}
export function playerHpPercent(units) {
    const players = units.filter((u) => u.team === 'player');
    if (players.length === 0)
        return 0;
    let cur = 0;
    let max = 0;
    for (const p of players) {
        cur += p.currentHp;
        max += computeFinalStat(p.stats, 'maxHp');
    }
    return max > 0 ? cur / max : 0;
}
