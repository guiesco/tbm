import { balanceConfig, labData } from './data.js';
import { getCovilBonuses } from './covil.js';
import {
  addFlatBonusToGearStats,
  boostGearStats,
  fuseGearBaseStats,
  gearStatScore,
  getGearSlot,
  getGearTypeTags,
  levelBracketFor,
  rollGearBaseStats,
} from './gear.js';
import { getEquippedGearIds, markInventoryItemNew } from './inventory.js';
import { applyContractAscension } from './monster-skills.js';
import { nextRarity, recycleGoldByRarity, RARITY_ORDER } from './progression.js';
import type {
  ContractItem,
  GearItem,
  InventoryItem,
  MaterialItem,
  MonsterInstance,
  Rarity,
  SaveSnapshot,
} from './types.js';

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export const LAB_MAX_LEVEL = 50;

const RARITY_LABELS: Record<string, string> = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  legendary: 'Lendário',
  immortal: 'Imortal',
  arcana: 'Arcana',
  celestial: 'Celestial',
};

/** XP necessário para subir do nível `level` para `level + 1`. */
export function labXpToNextLevel(level: number): number {
  if (level >= LAB_MAX_LEVEL) return 0;
  let need = 100;
  for (let l = 1; l < level; l++) {
    need = Math.floor(need * 1.2);
  }
  return need;
}

/** XP total acumulado para atingir o nível informado (nível 1 = 0). */
export function totalLabXpForLevel(level: number): number {
  let total = 0;
  let need = 100;
  for (let l = 1; l < level; l++) {
    total += need;
    need = Math.floor(need * 1.2);
  }
  return total;
}

export function getLabXpProgress(labXp: number, labLevel: number): {
  xpInLevel: number;
  xpToNext: number;
  pct: number;
} {
  const xpInLevel = labXp - totalLabXpForLevel(labLevel);
  const xpToNext = labXpToNextLevel(labLevel);
  const pct = xpToNext > 0 ? Math.min(100, (xpInLevel / xpToNext) * 100) : 100;
  return { xpInLevel, xpToNext, pct };
}

function labLevelFromXp(xp: number): number {
  let level = 1;
  let need = 100;
  let rem = xp;
  while (rem >= need && level < LAB_MAX_LEVEL) {
    rem -= need;
    level++;
    need = Math.floor(need * 1.2);
  }
  return level;
}

export interface LabUnlockItem {
  id: string;
  label: string;
}

export interface LabUnlockMilestone {
  level: number;
  items: LabUnlockItem[];
}

/** Marcos de desbloqueio do Lab agrupados por nível (funções, gates de fusão, etc.). */
export function getLabUnlockMilestones(): LabUnlockMilestone[] {
  const byLevel = new Map<number, LabUnlockItem[]>();

  const add = (level: number, id: string, label: string) => {
    const list = byLevel.get(level) ?? [];
    if (!list.some((x) => x.id === id)) list.push({ id, label });
    byLevel.set(level, list);
  };

  for (const fn of labData.functions) {
    add(fn.minLabLevel, fn.id, fn.name);
  }
  for (const gate of labData.fusionGates) {
    add(
      gate.minLabLevel,
      `fusion_${gate.maxOutputRarity}`,
      `Fusão até ${RARITY_LABELS[gate.maxOutputRarity] ?? gate.maxOutputRarity}`
    );
  }
  add(labData.monsterFusionUnlockLabLevel, 'monster_fusion', 'Fusão de Monstros');

  return [...byLevel.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([level, items]) => ({ level, items }));
}

function addLabXp(save: SaveSnapshot, action: string, xpMultiplier = 1): SaveSnapshot {
  const xpGain = Math.floor((labData.xpPerAction[action] ?? 10) * xpMultiplier);
  const labXp = save.labXp + xpGain;
  return { ...save, labXp, labLevel: labLevelFromXp(labXp) };
}

export function recycleItem(
  save: SaveSnapshot,
  itemId: string
): SaveSnapshot | { error: string } {
  const idx = save.inventory.findIndex((i) => i.id === itemId);
  if (idx < 0) return { error: 'item_not_found' };
  const item = save.inventory[idx];
  if (item.type !== 'gear') return { error: 'not_gear' };
  if (getEquippedGearIds(save).has(itemId)) return { error: 'gear_equipped' };
  const covilBonuses = getCovilBonuses(save);
  const gold = Math.floor(
    recycleGoldByRarity(item.rarity) * (1 + covilBonuses.recycleGoldPercent)
  );
  const inv = [...save.inventory];
  inv.splice(idx, 1);
  let next: SaveSnapshot = {
    ...save,
    inventory: inv,
    currencies: { gold: save.currencies.gold + gold },
  };
  next = addLabXp(next, 'recycle', 1 + covilBonuses.recycleXpPercent);
  return next;
}

function canFuseRarity(save: SaveSnapshot, rarity: Rarity): boolean {
  const out = nextRarity(rarity);
  if (!out) return false;
  const gate = labData.fusionGates.find((g) => g.maxOutputRarity === out);
  if (gate && save.labLevel < gate.minLabLevel) return false;
  return true;
}

export function suggestFusionBatch(
  save: SaveSnapshot,
  options?: { lockedIds?: string[]; targetRarity?: Rarity }
): { itemIds: string[] } | { error: string } {
  const locked = new Set(options?.lockedIds ?? save.inventoryLockedIds ?? []);
  const equipped = getEquippedGearIds(save);
  const gears = save.inventory.filter(
    (i): i is GearItem =>
      i.type === 'gear' && !locked.has(i.id) && !equipped.has(i.id)
  );

  if (gears.length < 9) return { error: 'need_9_items' };

  const byRarity = new Map<Rarity, GearItem[]>();
  for (const g of gears) {
    const list = byRarity.get(g.rarity) ?? [];
    list.push(g);
    byRarity.set(g.rarity, list);
  }

  const candidates = [...byRarity.keys()].filter((r) => {
    if (options?.targetRarity && r !== options.targetRarity) return false;
    return canFuseRarity(save, r) && (byRarity.get(r)?.length ?? 0) >= 9;
  });

  if (candidates.length === 0) return { error: 'no_fusable_rarity' };

  candidates.sort(
    (a, b) => RARITY_ORDER.indexOf(b) - RARITY_ORDER.indexOf(a)
  );
  const rarity = candidates[0];
  const pool = [...(byRarity.get(rarity) ?? [])].sort((a, b) => {
    if (a.itemLevel !== b.itemLevel) return a.itemLevel - b.itemLevel;
    const slotA = getGearSlot(a);
    const slotB = getGearSlot(b);
    if (slotA !== slotB) return slotA.localeCompare(slotB);
    return gearStatScore(a) - gearStatScore(b);
  });

  return { itemIds: pool.slice(0, 9).map((g) => g.id) };
}

export function fuseItems(
  save: SaveSnapshot,
  itemIds: string[]
): SaveSnapshot | { error: string } {
  if (itemIds.length !== 9) return { error: 'need_9_items' };
  const items = itemIds.map((id) => save.inventory.find((i) => i.id === id));
  if (items.some((i) => !i || i.type !== 'gear')) return { error: 'invalid_items' };
  const equipped = getEquippedGearIds(save);
  if (itemIds.some((id) => equipped.has(id))) return { error: 'gear_equipped' };
  const gears = items as GearItem[];
  const rarity = gears[0].rarity;
  if (!gears.every((g) => g.rarity === rarity)) return { error: 'same_rarity_required' };

  const outRarity = nextRarity(rarity);
  if (!outRarity) return { error: 'max_rarity' };

  const gate = labData.fusionGates.find((g) => g.maxOutputRarity === outRarity);
  if (gate && save.labLevel < gate.minLabLevel) {
    return { error: `lab_level_${gate.minLabLevel}_required` };
  }

  const inv = save.inventory.filter((i) => !itemIds.includes(i.id));
  const itemLevel = Math.max(...gears.map((g) => g.itemLevel));
  const { gearType, baseStats } = fuseGearBaseStats(gears, outRarity as Rarity, Math.random);
  const fused: GearItem = {
    id: uuid(),
    type: 'gear',
    gearType,
    rarity: outRarity as GearItem['rarity'],
    itemLevel,
    baseStats,
    allowedSpeciesTags: getGearTypeTags(gearType),
    proceduralKey: `${gearType}:${outRarity}:${levelBracketFor(itemLevel)}:0`,
  };
  inv.push(fused);

  let next: SaveSnapshot = markInventoryItemNew({ ...save, inventory: inv }, fused.id);
  next = addLabXp(next, 'fusion');
  return next;
}

export function getExportTax(rarity: string): number {
  return balanceConfig.exportTaxByRarity[rarity] ?? 500;
}

export function payExportTax(
  save: SaveSnapshot,
  rarity: string
): SaveSnapshot | { error: string } {
  const tax = getExportTax(rarity);
  if (save.currencies.gold < tax) return { error: 'insufficient_gold' };
  return {
    ...save,
    currencies: { gold: save.currencies.gold - tax },
  };
}

const IMMORTAL_INDEX = RARITY_ORDER.indexOf('immortal');
const ARCANA_INDEX = RARITY_ORDER.indexOf('arcana');

/** Gate de nível do Lab por função (lab-config.json). */
export function getLabFunctionGate(functionId: string) {
  return labData.functions.find((f) => f.id === functionId);
}

export function isLabFunctionUnlocked(save: SaveSnapshot, functionId: string): boolean {
  const fn = getLabFunctionGate(functionId);
  return !fn || save.labLevel >= fn.minLabLevel;
}

function requireLabLevel(
  save: SaveSnapshot,
  functionId: string
): { error: string } | null {
  const fn = getLabFunctionGate(functionId);
  if (fn && save.labLevel < fn.minLabLevel) {
    return { error: `lab_level_${fn.minLabLevel}_required` };
  }
  return null;
}

export function countMaterial(save: SaveSnapshot, materialKey: string): number {
  return save.inventory
    .filter((i): i is MaterialItem => i.type === 'material' && i.materialKey === materialKey)
    .reduce((s, m) => s + m.count, 0);
}

/** Consome N unidades de um material (decrementa count / remove stacks). */
export function consumeMaterial(
  save: SaveSnapshot,
  materialKey: string,
  count = 1
): SaveSnapshot | { error: string } {
  if (countMaterial(save, materialKey) < count) {
    return { error: `material_${materialKey}_required` };
  }
  let remaining = count;
  const inventory: InventoryItem[] = [];
  for (const item of save.inventory) {
    if (remaining > 0 && item.type === 'material' && item.materialKey === materialKey) {
      const take = Math.min(remaining, item.count);
      remaining -= take;
      if (item.count - take > 0) {
        inventory.push({ ...item, count: item.count - take });
      }
      continue;
    }
    inventory.push(item);
  }
  return { ...save, inventory };
}

function uuidGene(): string {
  return uuid().replace(/-/g, '').slice(0, 32);
}

/**
 * Incubação (Lab 3+): contrato + incubate_egg → monstro com head-start de
 * nível 5. Contratos Arcana+ também exigem uma Pedra de Alfa.
 */
export function incubateContract(
  save: SaveSnapshot,
  contractId: string
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'incubate');
  if (gate) return gate;

  const contract = save.inventory.find(
    (i): i is ContractItem => i.id === contractId && i.type === 'contract'
  );
  if (!contract) return { error: 'contract_not_found' };
  if (!save.speciesUnlocked.includes(contract.speciesId)) {
    return { error: 'species_locked' };
  }

  let next = consumeMaterial(save, 'incubate_egg', 1);
  if ('error' in next) return next;
  if (RARITY_ORDER.indexOf(contract.rarity) >= ARCANA_INDEX) {
    const withAlpha = consumeMaterial(next, 'pedra_alfa', 1);
    if ('error' in withAlpha) return withAlpha;
    next = withAlpha;
  }

  const existing = save.monsters.find((m) => m.speciesId === contract.speciesId);
  let result: SaveSnapshot;

  if (!existing) {
    const created = applyContractAscension(next, {
      speciesId: contract.speciesId,
      geneSeed: contract.geneSeed,
      rarity: contract.rarity,
    }, { level: 5 });
    if ('error' in created) return created;
    result = {
      ...created,
      inventory: created.inventory.filter((i) => i.id !== contractId),
    };
  } else {
    const ascended = applyContractAscension(next, {
      speciesId: contract.speciesId,
      geneSeed: contract.geneSeed,
      rarity: contract.rarity,
    });
    if ('error' in ascended) return ascended;
    result = {
      ...ascended,
      inventory: ascended.inventory.filter((i) => i.id !== contractId),
    };
  }

  return addLabXp(result, 'incubate');
}

/** Marca (Lab 5+, gear uncommon+): mark_spore → +10% stats, uma vez por item. */
export function markGear(
  save: SaveSnapshot,
  gearId: string
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'mark');
  if (gate) return gate;

  const gear = save.inventory.find(
    (i): i is GearItem => i.id === gearId && i.type === 'gear'
  );
  if (!gear) return { error: 'item_not_found' };
  if (gear.marked) return { error: 'already_marked' };
  if (RARITY_ORDER.indexOf(gear.rarity) < RARITY_ORDER.indexOf('uncommon')) {
    return { error: 'uncommon_or_higher_required' };
  }

  const consumed = consumeMaterial(save, 'mark_spore', 1);
  if ('error' in consumed) return consumed;

  const boosted: GearItem = {
    ...boostGearStats(gear, 1.1),
    marked: true,
  };

  const next = {
    ...consumed,
    inventory: consumed.inventory.map((i) => (i.id === gearId ? boosted : i)),
  };
  return addLabXp(next, 'mark');
}

/**
 * Limpeza (Lab 5+): reroll dos stats do gear. Consome slime_gel ×2
 * (void_shard para Immortal+). Remove a marca.
 */
export function cleanseGear(
  save: SaveSnapshot,
  gearId: string,
  rng: () => number = Math.random
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'cleanse');
  if (gate) return gate;

  const gear = save.inventory.find(
    (i): i is GearItem => i.id === gearId && i.type === 'gear'
  );
  if (!gear) return { error: 'item_not_found' };

  const isHighTier = RARITY_ORDER.indexOf(gear.rarity) >= IMMORTAL_INDEX;
  const consumed = isHighTier
    ? consumeMaterial(save, 'void_shard', 1)
    : consumeMaterial(save, 'slime_gel', 2);
  if ('error' in consumed) return consumed;

  const rerolled: GearItem = {
    ...gear,
    marked: false,
    baseStats: rollGearBaseStats(gear.gearType, gear.itemLevel, gear.rarity, rng),
  };

  const next = {
    ...consumed,
    inventory: consumed.inventory.map((i) => (i.id === gearId ? rerolled : i)),
  };
  return addLabXp(next, 'cleanse');
}

const OFFERING_GOLD_BY_KEY: Record<string, number> = {
  offering_coin_common: 750,
  offering_coin_legendary: 7500,
  covil_shard: 1500,
  void_shard: 3000,
};

/** Oferenda (Lab 8+): converte moedas/fragmentos em gold. */
export function offerMaterial(
  save: SaveSnapshot,
  materialKey: string
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'offering');
  if (gate) return gate;

  const gold = OFFERING_GOLD_BY_KEY[materialKey];
  if (!gold) return { error: 'not_offerable' };

  const consumed = consumeMaterial(save, materialKey, 1);
  if ('error' in consumed) return consumed;

  const next = {
    ...consumed,
    currencies: { gold: consumed.currencies.gold + gold },
    sessionGold: consumed.sessionGold + gold,
  };
  return addLabXp(next, 'offering');
}

/**
 * Runa gravada (Lab 10+, gear Immortal+): rune_ichor → bônus flat
 * proporcional ao nível do item, uma vez por item.
 */
export function engraveRune(
  save: SaveSnapshot,
  gearId: string
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'rune_grave');
  if (gate) return gate;

  const gear = save.inventory.find(
    (i): i is GearItem => i.id === gearId && i.type === 'gear'
  );
  if (!gear) return { error: 'item_not_found' };
  if (gear.runeEngraved) return { error: 'already_engraved' };
  if (RARITY_ORDER.indexOf(gear.rarity) < IMMORTAL_INDEX) {
    return { error: 'immortal_or_higher_required' };
  }

  const consumed = consumeMaterial(save, 'rune_ichor', 1);
  if ('error' in consumed) return consumed;

  const bonus = 5 + Math.floor(gear.itemLevel * 0.5);
  const engraved: GearItem = addFlatBonusToGearStats(
    { ...gear, runeEngraved: true },
    { attackDamage: bonus, armor: bonus }
  );

  const next = {
    ...consumed,
    inventory: consumed.inventory.map((i) => (i.id === gearId ? engraved : i)),
  };
  return addLabXp(next, 'rune_grave');
}

/** Selo (Lab 15+): seal_dust → contrato selado (exigido para exportar Arcana+). */
export function sealContract(
  save: SaveSnapshot,
  contractId: string
): SaveSnapshot | { error: string } {
  const gate = requireLabLevel(save, 'seal');
  if (gate) return gate;

  const contract = save.inventory.find(
    (i): i is ContractItem => i.id === contractId && i.type === 'contract'
  );
  if (!contract) return { error: 'contract_not_found' };
  if (contract.sealed) return { error: 'already_sealed' };
  if (RARITY_ORDER.indexOf(contract.rarity) < IMMORTAL_INDEX) {
    return { error: 'immortal_or_higher_required' };
  }

  const consumed = consumeMaterial(save, 'seal_dust', 1);
  if ('error' in consumed) return consumed;

  const next = {
    ...consumed,
    inventory: consumed.inventory.map((i) =>
      i.id === contractId ? { ...contract, sealed: true } : i
    ),
  };
  return addLabXp(next, 'seal');
}

/** Validação de exportação: Immortal+ sempre; Arcana+ exige selo do Lab. */
export function validateContractExport(
  contract: ContractItem
): { ok: true } | { error: string } {
  const idx = RARITY_ORDER.indexOf(contract.rarity);
  if (idx < IMMORTAL_INDEX) return { error: 'immortal_or_higher_required' };
  if (idx >= ARCANA_INDEX && !contract.sealed) return { error: 'seal_required' };
  return { ok: true };
}

export function fuseMonsterContracts(
  save: SaveSnapshot,
  contractIdA: string,
  contractIdB: string,
  options?: { useFusionCore?: boolean }
): SaveSnapshot | { error: string } {
  const minLabLevel = balanceConfig.monsterFusionMinLabLevel;
  if (save.labLevel < minLabLevel) {
    return { error: `lab_level_${minLabLevel}_required` };
  }

  const a = save.inventory.find((i) => i.id === contractIdA && i.type === 'contract');
  const b = save.inventory.find((i) => i.id === contractIdB && i.type === 'contract');
  if (!a || !b || a.type !== 'contract' || b.type !== 'contract') {
    return { error: 'contracts_not_found' };
  }

  const aIdx = RARITY_ORDER.indexOf(a.rarity);
  const bIdx = RARITY_ORDER.indexOf(b.rarity);
  if (aIdx < IMMORTAL_INDEX || bIdx < IMMORTAL_INDEX) {
    return { error: 'immortal_or_higher_required' };
  }

  // fusion_core garante o upgrade de raridade (sem core: 15% de chance).
  let base: SaveSnapshot = save;
  let upgraded = Math.random() < 0.15;
  if (options?.useFusionCore) {
    const consumed = consumeMaterial(save, 'fusion_core', 1);
    if ('error' in consumed) return consumed;
    base = consumed;
    upgraded = true;
  }

  const outRarityIdx = Math.min(
    RARITY_ORDER.length - 1,
    Math.max(aIdx, bIdx) + (upgraded ? 1 : 0)
  );
  const outRarity = RARITY_ORDER[outRarityIdx] as Rarity;

  const child: ContractItem = {
    id: uuid(),
    type: 'contract',
    speciesId: Math.random() < 0.5 ? a.speciesId : b.speciesId,
    rarity: outRarity,
    geneSeed: uuidGene(),
  };

  const inv = base.inventory.filter((i) => i.id !== contractIdA && i.id !== contractIdB);
  inv.push(child);

  let next: SaveSnapshot = markInventoryItemNew({ ...base, inventory: inv }, child.id);
  next = addLabXp(next, 'fusion');
  return next;
}
