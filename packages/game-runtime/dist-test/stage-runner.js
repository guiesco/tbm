import { tickCombatRound, computeFinalStat, } from '@tbm/combat-engine';
import { bossSkillsForHp, buildPlayerUnits, playerHpPercent, spawnEnemies, } from './combat-units.js';
import { enemiesData, speciesData } from './data.js';
import { openChest, rollKillDrop } from './drops.js';
import { getInventoryLimits } from './inventory.js';
import { getStageById, onStageClear, resolveIdleStageAfterClear, } from './stages.js';
import { addXp } from './progression.js';
import { ascensionRewardMultiplier } from './ascension.js';
import { getCovilBonuses } from './covil.js';
import { balanceConfig } from './data.js';
const FLOATER_TTL_MS = 800;
const VFX_TTL_MS = 350;
const MAX_FLOATERS = 20;
const MAX_DROP_LOG = 40;
export class StageRunner {
    onSaveChange;
    save;
    combat = null;
    waveIndex = 0;
    enemiesSpawned = 0;
    phase = 'idle';
    rngSeed = 42;
    killCount = 0;
    lastEvent;
    floaters = [];
    vfxList = [];
    floaterSeq = 0;
    vfxSeq = 0;
    /** Timers (ms restantes) por regra de auto-open do Covil. */
    autoOpenTimers = {};
    /** Cooldown de respawn após derrota (consequência leve). */
    defeatTimerMs = 0;
    /** Última vez (epoch ms) que cada unidade tomou dano — usado pro hit flash. */
    lastHitAt = {};
    combatStats = new Map();
    dropLog = [];
    dropTotals = { kills: 0, gold: 0, xp: 0, chests: 0 };
    dropLogSeq = 0;
    constructor(save, onSaveChange) {
        this.onSaveChange = onSaveChange;
        this.save = save;
    }
    getSave() {
        return this.save;
    }
    setSave(save) {
        this.save = save;
    }
    resolveLabel(unit) {
        if (unit.speciesId) {
            const sp = speciesData.species.find((s) => s.id === unit.speciesId);
            if (sp)
                return sp.name;
        }
        if (unit.enemyArchetypeId) {
            const arch = enemiesData.archetypes.find((e) => e.id === unit.enemyArchetypeId);
            if (arch?.name)
                return arch.name;
        }
        return unit.displayName;
    }
    mapUnits() {
        if (!this.combat)
            return [];
        const now = Date.now();
        return this.combat.units.map((u) => ({
            id: u.id,
            team: u.team,
            label: this.resolveLabel(u),
            visualId: u.visualId,
            x: u.x,
            y: u.y,
            formationSlot: u.formationSlot,
            hp: u.currentHp,
            maxHp: computeFinalStat(u.stats, 'maxHp'),
            delivery: u.delivery,
            element: u.element,
            alive: u.currentHp > 0,
            isBoss: u.isBoss,
            hit: now - (this.lastHitAt[u.id] ?? 0) < 200,
        }));
    }
    resetSessionLogs() {
        this.combatStats.clear();
        this.dropLog = [];
        this.dropTotals = { kills: 0, gold: 0, xp: 0, chests: 0 };
        this.dropLogSeq = 0;
    }
    ensureCombatStat(unit) {
        const existing = this.combatStats.get(unit.id);
        if (existing) {
            existing.alive = unit.currentHp > 0;
            return existing;
        }
        const entry = {
            unitId: unit.id,
            label: this.resolveLabel(unit),
            team: unit.team,
            alive: unit.currentHp > 0,
            damageDealt: 0,
            healingDone: 0,
            damageDefended: 0,
        };
        this.combatStats.set(unit.id, entry);
        return entry;
    }
    aggregateCombatStats(events) {
        const units = this.combat?.units ?? [];
        for (const u of units)
            this.ensureCombatStat(u);
        for (const ev of events) {
            if (ev.type === 'damage') {
                const attacker = units.find((u) => u.id === ev.attackerId);
                const defender = units.find((u) => u.id === ev.targetId);
                if (attacker) {
                    this.ensureCombatStat(attacker).damageDealt += ev.amount;
                }
                if (defender) {
                    const mitigated = ev.mitigated ?? (ev.blocked ? ev.amount : 0);
                    if (mitigated > 0) {
                        this.ensureCombatStat(defender).damageDefended += mitigated;
                    }
                }
            }
            else if (ev.type === 'heal') {
                const source = ev.sourceId
                    ? units.find((u) => u.id === ev.sourceId)
                    : units.find((u) => u.id === ev.targetId);
                if (source) {
                    this.ensureCombatStat(source).healingDone += ev.amount;
                }
            }
        }
        for (const u of units) {
            const entry = this.combatStats.get(u.id);
            if (entry)
                entry.alive = u.currentHp > 0;
        }
    }
    ingestEvents(events) {
        const now = Date.now();
        const units = this.combat?.units ?? [];
        this.aggregateCombatStats(events);
        for (const ev of events) {
            if (ev.type === 'damage') {
                const target = units.find((u) => u.id === ev.targetId);
                if (!target)
                    continue;
                this.lastHitAt[target.id] = now;
                this.floaters.push({
                    id: `f_${this.floaterSeq++}`,
                    x: target.x,
                    y: target.y - 8,
                    text: ev.crit ? `-${ev.amount}!` : `-${ev.amount}`,
                    kind: ev.crit ? 'crit' : 'damage',
                    ttlMs: FLOATER_TTL_MS,
                });
                const attacker = units.find((u) => u.id === ev.attackerId);
                if (attacker) {
                    this.vfxList.push({
                        id: `v_${this.vfxSeq++}`,
                        kind: ev.delivery === 'aoe' ? 'aoe' : ev.delivery === 'projectile' ? 'projectile' : 'melee',
                        fromX: attacker.x,
                        fromY: attacker.y,
                        toX: target.x,
                        toY: target.y,
                        element: ev.element,
                        ttlMs: VFX_TTL_MS,
                    });
                }
            }
            else if (ev.type === 'heal') {
                const target = units.find((u) => u.id === ev.targetId);
                if (!target)
                    continue;
                this.floaters.push({
                    id: `f_${this.floaterSeq++}`,
                    x: target.x,
                    y: target.y - 8,
                    text: `+${ev.amount}`,
                    kind: 'heal',
                    ttlMs: FLOATER_TTL_MS,
                });
            }
            else if (ev.type === 'skill_cast') {
                const caster = units.find((u) => u.id === ev.casterId);
                if (caster) {
                    this.floaters.push({
                        id: `f_${this.floaterSeq++}`,
                        x: caster.x,
                        y: caster.y - 12,
                        text: ev.skillId.replace(/_/g, ' '),
                        kind: 'skill',
                        ttlMs: FLOATER_TTL_MS,
                    });
                }
            }
            else if (ev.type === 'miss') {
                const target = units.find((u) => u.id === ev.targetId);
                if (target) {
                    this.floaters.push({
                        id: `f_${this.floaterSeq++}`,
                        x: target.x,
                        y: target.y - 8,
                        text: 'miss',
                        kind: 'miss',
                        ttlMs: FLOATER_TTL_MS,
                    });
                }
            }
        }
        if (this.floaters.length > MAX_FLOATERS) {
            this.floaters = this.floaters.slice(-MAX_FLOATERS);
        }
    }
    pruneFloaters(deltaMs) {
        for (const f of this.floaters)
            f.ttlMs -= deltaMs;
        for (const v of this.vfxList)
            v.ttlMs -= deltaMs;
        this.floaters = this.floaters.filter((f) => f.ttlMs > 0);
        this.vfxList = this.vfxList.filter((v) => v.ttlMs > 0);
    }
    getView() {
        const stage = getStageById(this.save.activeStageId);
        const waves = stage?.enemyWaves ?? [];
        const enemiesAlive = this.combat?.units.filter((u) => u.team === 'enemy' && u.currentHp > 0).length ?? 0;
        return {
            phase: this.phase,
            stageId: this.save.activeStageId,
            waveIndex: this.waveIndex,
            waveTotal: waves.length,
            enemiesAlive,
            playerHpPct: this.combat ? playerHpPercent(this.combat.units) : 1,
            lastEvent: this.lastEvent,
            units: this.mapUnits(),
            floaters: [...this.floaters],
            vfx: [...this.vfxList],
            combatStats: [...this.combatStats.values()].sort((a, b) => {
                if (a.team !== b.team)
                    return a.team === 'player' ? -1 : 1;
                return b.damageDealt - a.damageDealt;
            }),
            dropLog: [...this.dropLog],
            dropTotals: { ...this.dropTotals },
        };
    }
    start(stageId) {
        if (stageId) {
            this.save = { ...this.save, activeStageId: stageId };
            this.onSaveChange(this.save);
        }
        this.waveIndex = 0;
        this.enemiesSpawned = 0;
        this.killCount = 0;
        this.floaters = [];
        this.vfxList = [];
        this.resetSessionLogs();
        this.spawnWave();
        if (this.phase !== 'stage_clear') {
            this.phase = 'fighting';
        }
    }
    continueAfterStageClear() {
        const clearedId = this.save.activeStageId;
        const { save, stageId } = resolveIdleStageAfterClear(this.save, clearedId);
        this.save = save;
        this.lastEvent =
            save.idleMode === 'advance' && stageId !== clearedId
                ? `Avançando → ${stageId}`
                : `Repetindo ${stageId}`;
        this.start(stageId);
    }
    spawnWave() {
        const stage = getStageById(this.save.activeStageId);
        if (!stage)
            return;
        const wave = stage.enemyWaves[this.waveIndex];
        if (!wave) {
            this.phase = 'stage_clear';
            this.lastEvent = 'Stage limpo!';
            this.save = onStageClear(this.save, stage.id);
            this.onSaveChange(this.save);
            return;
        }
        const preservePlayers = this.waveIndex > 0 && this.combat;
        const players = preservePlayers
            ? this.combat.units.filter((u) => u.team === 'player')
            : buildPlayerUnits(this.save);
        const enemies = [];
        let idx = 0;
        for (const group of wave.enemies) {
            const spawned = spawnEnemies(group.enemyId, group.count, group.hpScale, group.dmgScale, stage.recommendedLevel, this.enemiesSpawned + idx, group.levelOffset ?? 0);
            idx += group.count;
            enemies.push(...spawned);
        }
        this.enemiesSpawned += idx;
        const prevCombat = preservePlayers ? this.combat : null;
        this.combat = {
            units: [...players, ...enemies],
            stageLevel: stage.recommendedLevel,
            tick: prevCombat?.tick ?? 0,
            rngSeed: this.rngSeed,
            events: [],
            elapsedMs: prevCombat?.elapsedMs ?? 0,
            skillCooldowns: prevCombat?.skillCooldowns,
            playerCooldowns: prevCombat?.playerCooldowns,
            enemyCooldowns: prevCombat?.enemyCooldowns,
            pendingTraps: prevCombat?.pendingTraps,
        };
        this.phase = 'fighting';
    }
    /** Nós auto_open_chest do Covil: abre baús sozinho a cada cooldown. */
    async tickAutoOpen(deltaMs) {
        const rules = getCovilBonuses(this.save).autoOpen;
        for (const rule of rules) {
            const key = rule.chestType;
            const remaining = (this.autoOpenTimers[key] ?? rule.cooldownSec * 1000) - deltaMs;
            if (remaining > 0) {
                this.autoOpenTimers[key] = remaining;
                continue;
            }
            this.autoOpenTimers[key] = rule.cooldownSec * 1000;
            const chest = this.save.chestSlots.find((c) => {
                if (!c)
                    return false;
                return key === 'boss'
                    ? c.chestId.startsWith('chest_boss')
                    : !c.chestId.startsWith('chest_boss');
            });
            if (!chest)
                continue;
            const result = await openChest(this.save, chest.id);
            if (!('error' in result)) {
                this.save = result.save;
                this.lastEvent = result.message ?? 'Baú aberto automaticamente (Covil)';
                this.onSaveChange(this.save);
            }
        }
    }
    /** Bosses trocam de fase conforme o HP cai (boss-scripts.json). */
    applyBossPhases() {
        if (!this.combat)
            return;
        let changed = false;
        const units = this.combat.units.map((u) => {
            if (!u.isBoss || !u.enemyArchetypeId || u.currentHp <= 0)
                return u;
            const maxHp = computeFinalStat(u.stats, 'maxHp');
            const hpPct = maxHp > 0 ? u.currentHp / maxHp : 0;
            const desired = bossSkillsForHp(u.enemyArchetypeId, hpPct);
            if (!desired)
                return u;
            const current = u.skillIds ?? [];
            if (desired.length === current.length &&
                desired.every((s, i) => current[i] === s)) {
                return u;
            }
            changed = true;
            if (desired.length > current.length) {
                this.lastEvent = `${u.displayName} entrou em fúria!`;
            }
            return { ...u, skillIds: desired };
        });
        if (changed)
            this.combat = { ...this.combat, units };
    }
    async tick(deltaMs) {
        await this.tickAutoOpen(deltaMs);
        if (this.phase === 'defeat') {
            this.defeatTimerMs -= deltaMs;
            this.pruneFloaters(deltaMs);
            if (this.defeatTimerMs <= 0) {
                this.waveIndex = 0;
                this.enemiesSpawned = 0;
                this.spawnWave();
            }
            return;
        }
        if (this.phase === 'stage_clear') {
            this.continueAfterStageClear();
            return;
        }
        if (this.phase !== 'fighting' || !this.combat)
            return;
        this.pruneFloaters(deltaMs);
        // Apenas inimigos vivos antes do tick: mortos não podem "morrer de novo"
        // (drops/XP eram multiplicados a cada tick para cadáveres da onda).
        const prevAliveEnemyIds = new Set(this.combat.units
            .filter((u) => u.team === 'enemy' && u.currentHp > 0)
            .map((u) => u.id));
        const prevAlivePlayerIds = new Set(this.combat.units
            .filter((u) => u.team === 'player' && u.currentHp > 0)
            .map((u) => u.id));
        this.combat = tickCombatRound(this.combat, deltaMs);
        this.rngSeed++;
        this.ingestEvents(this.combat.events);
        this.applyBossPhases();
        const stage = getStageById(this.save.activeStageId);
        const dropTableId = stage?.dropTableId ?? 'drop_act1_s1_normal';
        const rng = () => {
            this.rngSeed = (this.rngSeed * 1103515245 + 12345) & 0x7fffffff;
            return this.rngSeed / 0x7fffffff;
        };
        const covilBonuses = getCovilBonuses(this.save);
        const ascMult = ascensionRewardMultiplier(this.save);
        const stageLevel = stage?.recommendedLevel ?? 1;
        const baseXpPerKill = balanceConfig.xpPerKillBase + Math.floor(stageLevel * balanceConfig.xpPerKillPerStageLevel);
        const xpPerKill = Math.floor(baseXpPerKill * (1 + covilBonuses.monsterXpPercent) * ascMult);
        // VFX de morte para qualquer unidade que caiu neste tick.
        for (const u of this.combat.units) {
            const died = u.currentHp <= 0 &&
                (prevAliveEnemyIds.has(u.id) || prevAlivePlayerIds.has(u.id));
            if (died) {
                this.vfxList.push({
                    id: `v_${this.vfxSeq++}`,
                    kind: 'death',
                    fromX: u.x,
                    fromY: u.y,
                    toX: u.x,
                    toY: u.y,
                    element: u.element,
                    ttlMs: VFX_TTL_MS,
                });
            }
        }
        for (const u of this.combat.units) {
            if (u.team === 'enemy' && prevAliveEnemyIds.has(u.id) && u.currentHp <= 0) {
                const limits = getInventoryLimits(this.save);
                const drop = await rollKillDrop(this.save, dropTableId, rng, stage?.dropRatePermille ?? 1000, limits.chestDropBonusPermille);
                this.save = drop.save;
                // drop.save já creditou drop.gold; aqui soma os bônus de Covil/Ascensão.
                let totalGold = drop.gold ?? 0;
                if (drop.gold) {
                    const bonusGold = Math.floor(drop.gold * ((1 + covilBonuses.goldPerKillPercent) * ascMult - 1));
                    if (bonusGold > 0) {
                        totalGold += bonusGold;
                        this.save = {
                            ...this.save,
                            currencies: { gold: this.save.currencies.gold + bonusGold },
                            sessionGold: this.save.sessionGold + bonusGold,
                        };
                    }
                }
                if (totalGold > 0) {
                    this.floaters.push({
                        id: `f_${this.floaterSeq++}`,
                        x: u.x,
                        y: u.y - 14,
                        text: `+${totalGold}g`,
                        kind: 'loot',
                        ttlMs: FLOATER_TTL_MS,
                    });
                }
                const chestId = drop.item?.type === 'chest' ? drop.item.chestId : undefined;
                if (drop.message) {
                    this.lastEvent = drop.message;
                    this.floaters.push({
                        id: `f_${this.floaterSeq++}`,
                        x: u.x,
                        y: u.y - 20,
                        text: '📦',
                        kind: 'loot',
                        ttlMs: FLOATER_TTL_MS,
                    });
                }
                const formationCount = this.save.formation.filter(Boolean).length;
                const totalXpThisKill = xpPerKill * formationCount;
                this.dropTotals.kills++;
                this.dropTotals.gold += totalGold;
                this.dropTotals.xp += totalXpThisKill;
                if (chestId)
                    this.dropTotals.chests++;
                this.dropLog.push({
                    id: `drop_${this.dropLogSeq++}`,
                    timestamp: Date.now(),
                    enemyLabel: this.resolveLabel(u),
                    gold: totalGold,
                    xpPerMonster: xpPerKill,
                    chestId,
                });
                if (this.dropLog.length > MAX_DROP_LOG) {
                    this.dropLog = this.dropLog.slice(-MAX_DROP_LOG);
                }
                for (const slotId of this.save.formation) {
                    if (!slotId)
                        continue;
                    const mi = this.save.monsters.find((m) => m.instanceId === slotId);
                    if (!mi)
                        continue;
                    const result = addXp(mi, xpPerKill);
                    this.save = {
                        ...this.save,
                        monsters: this.save.monsters.map((m) => m.instanceId === slotId ? { ...m, level: result.level, xp: result.xp } : m),
                    };
                    if (result.leveledUp)
                        this.lastEvent = `${mi.speciesId} nível ${result.level}!`;
                }
                if (totalXpThisKill > 0) {
                    this.save = { ...this.save, sessionXp: this.save.sessionXp + totalXpThisKill };
                }
                this.killCount++;
            }
        }
        const playersAlive = this.combat.units.some((u) => u.team === 'player' && u.currentHp > 0);
        const enemiesAlive = this.combat.units.some((u) => u.team === 'enemy' && u.currentHp > 0);
        if (!playersAlive) {
            // Consequência leve: cooldown de respawn para a derrota ter peso.
            this.phase = 'defeat';
            this.defeatTimerMs = 5000;
            this.lastEvent = 'Derrota — recuando por 5s...';
            return;
        }
        if (!enemiesAlive) {
            this.phase = 'wave_clear';
            this.waveIndex++;
            const st = getStageById(this.save.activeStageId);
            if (this.waveIndex >= (st?.enemyWaves.length ?? 1)) {
                this.phase = 'stage_clear';
                this.lastEvent = 'Stage limpo!';
                this.save = onStageClear(this.save, this.save.activeStageId);
            }
            else {
                this.lastEvent = `Onda ${this.waveIndex} limpa`;
                this.spawnWave();
            }
            this.onSaveChange(this.save);
        }
    }
}
