import { covilData } from './data.js';
import { ensureChestSlotsArray } from './inventory.js';
import type { SaveSnapshot } from './types.js';

export function getPurchasableNodes(save: SaveSnapshot, limit = 5) {
  return covilData.nodes
    .filter(
      (n) =>
        !save.covilRunesUnlocked.includes(n.nodeId) &&
        n.requires.every((r) => save.covilRunesUnlocked.includes(r))
    )
    .slice(0, limit);
}

/** Soma dos nós stat_all comprados (fração direta: 0.01 = +1% HP/ATK). */
export function computeCovilStatBonus(covilRunesUnlocked: string[]): number {
  let total = 0;
  for (const nodeId of covilRunesUnlocked) {
    const node = covilData.nodes.find((n) => n.nodeId === nodeId);
    if (node?.effect.type === 'stat_all' && typeof node.effect.value === 'number') {
      total += node.effect.value;
    }
  }
  return total;
}

export function purchaseNode(
  save: SaveSnapshot,
  nodeId: string
): SaveSnapshot | { error: string } {
  const node = covilData.nodes.find((n) => n.nodeId === nodeId);
  if (!node) return { error: 'node_not_found' };
  if (save.covilRunesUnlocked.includes(nodeId)) return { error: 'already_owned' };
  if (!node.requires.every((r) => save.covilRunesUnlocked.includes(r))) {
    return { error: 'requirements_not_met' };
  }
  if (save.currencies.gold < node.goldCost) return { error: 'insufficient_gold' };

  const runes = [...save.covilRunesUnlocked, nodeId];
  let next: SaveSnapshot = {
    ...save,
    covilRunesUnlocked: runes,
    covilStatBonus: computeCovilStatBonus(runes),
    currencies: { gold: save.currencies.gold - node.goldCost },
  };

  if (node.effect.type === 'formation_slot') {
    next = { ...next, formationSlots: Math.min(3, next.formationSlots + 1) };
  }

  if (
    node.effect.type === 'chest_stack' ||
    node.effect.type === 'stash_page'
  ) {
    next = { ...next, chestSlots: ensureChestSlotsArray(next) };
  }

  return next;
}

export interface AutoOpenRule {
  chestType: string;
  cooldownSec: number;
}

export interface CovilBonuses {
  goldPerKillPercent: number;
  goldBossPercent: number;
  recycleGoldPercent: number;
  monsterXpPercent: number;
  recycleXpPercent: number;
  activeSkillSlots: number;
  /** Branch SE (combate): bônus aditivos por stat. */
  attackPercent: number;
  armorPercent: number;
  speedPercent: number;
  /** Branch central (war): eficiência offline extra por recurso. */
  offlineGoldPercent: number;
  offlineXpPercent: number;
  autoOpen: AutoOpenRule[];
}

export function getCovilBonuses(save: SaveSnapshot): CovilBonuses {
  const bonuses: CovilBonuses = {
    goldPerKillPercent: 0,
    goldBossPercent: 0,
    recycleGoldPercent: 0,
    monsterXpPercent: 0,
    recycleXpPercent: 0,
    activeSkillSlots: 2,
    attackPercent: 0,
    armorPercent: 0,
    speedPercent: 0,
    offlineGoldPercent: 0,
    offlineXpPercent: 0,
    autoOpen: [],
  };

  for (const nodeId of save.covilRunesUnlocked) {
    const node = covilData.nodes.find((n) => n.nodeId === nodeId);
    if (!node) continue;
    const v = (node.effect.value as number) ?? 0;
    switch (node.effect.type) {
      case 'gold_per_kill':
        bonuses.goldPerKillPercent += v;
        break;
      case 'gold_boss':
        bonuses.goldBossPercent += v;
        break;
      case 'recycle_gold_bonus':
        bonuses.recycleGoldPercent += v;
        break;
      case 'monster_xp':
        bonuses.monsterXpPercent += v;
        break;
      case 'recycle_xp_bonus':
        bonuses.recycleXpPercent += v;
        break;
      case 'active_skill_slot':
        bonuses.activeSkillSlots = Math.max(bonuses.activeSkillSlots, v);
        break;
      case 'attack':
        bonuses.attackPercent += v;
        break;
      case 'armor':
        bonuses.armorPercent += v;
        break;
      case 'speed':
        bonuses.speedPercent += v;
        break;
      case 'offline_reward_percent':
        if (node.effect.stat === 'xp') bonuses.offlineXpPercent += v;
        else bonuses.offlineGoldPercent += v;
        break;
      case 'auto_open_chest':
        bonuses.autoOpen.push({
          chestType: node.effect.chestType ?? 'common',
          cooldownSec: node.effect.cooldownSec ?? 300,
        });
        break;
    }
  }

  return bonuses;
}
