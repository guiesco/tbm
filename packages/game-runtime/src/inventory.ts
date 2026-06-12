import inventoryConfigJson from '@tbm/game-data/data/inventory-config.json' with { type: 'json' };
import { covilData } from './data.js';
import { RARITY_ORDER } from './progression.js';
import type {
  ChestItem,
  GearItem,
  InventoryItem,
  MaterialItem,
  Rarity,
  SaveSnapshot,
} from './types.js';

export const inventoryConfig = inventoryConfigJson as {
  baseGearMaterialCapacity: number;
  baseChestSlots: number;
  maxChestSlots: number;
  contractsUncapped: boolean;
  stashPageSize: number;
  chestOverflowGold: number;
};

export interface InventoryLimits {
  gearMaterialCapacity: number;
  chestSlotCount: number;
  chestDropBonusPermille: number;
}

export function getInventoryLimits(save: SaveSnapshot): InventoryLimits {
  let extraChestSlots = 0;
  let chestDropBonusPermille = 0;
  let extraCapacity = 0;

  for (const nodeId of save.covilRunesUnlocked) {
    const node = covilData.nodes.find((n) => n.nodeId === nodeId);
    if (!node) continue;
    if (node.effect.type === 'chest_stack') extraChestSlots += 1;
    if (node.effect.type === 'chest_drop_chance') {
      chestDropBonusPermille += Math.round((node.effect.value ?? 0) * 1000);
    }
    if (node.effect.type === 'stash_page') {
      extraCapacity += inventoryConfig.stashPageSize;
    }
  }

  const chestSlotCount = Math.min(
    inventoryConfig.maxChestSlots,
    inventoryConfig.baseChestSlots + extraChestSlots
  );

  return {
    gearMaterialCapacity: inventoryConfig.baseGearMaterialCapacity + extraCapacity,
    chestSlotCount,
    chestDropBonusPermille,
  };
}

/** Gear desequipado + materiais — itens que ocupam slot do inventário. */
export function countGearAndMaterials(save: SaveSnapshot): number {
  const equipped = getEquippedGearIds(save);
  return save.inventory.filter(
    (i) => (i.type === 'gear' && !equipped.has(i.id)) || i.type === 'material'
  ).length;
}

/** IDs de gear atualmente equipados em algum monstro. */
export function getEquippedGearIds(save: SaveSnapshot): Set<string> {
  const ids = new Set<string>();
  for (const monster of save.monsters) {
    for (const gearId of Object.values(monster.gear)) {
      if (gearId) ids.add(gearId);
    }
  }
  return ids;
}

export function isGearEquipped(save: SaveSnapshot, gearId: string): boolean {
  return getEquippedGearIds(save).has(gearId);
}

/** Gear no inventário que não está equipado em nenhum monstro. */
export function getUnequippedGear(save: SaveSnapshot): GearItem[] {
  const equipped = getEquippedGearIds(save);
  return save.inventory.filter(
    (i): i is GearItem => i.type === 'gear' && !equipped.has(i.id)
  );
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function ensureChestSlotsArray(save: SaveSnapshot): (ChestItem | null)[] {
  const limits = getInventoryLimits(save);
  const slots = [...(save.chestSlots ?? [])];
  while (slots.length < limits.chestSlotCount) slots.push(null);
  if (slots.length > limits.chestSlotCount) {
    return slots.slice(0, limits.chestSlotCount);
  }
  return slots;
}

export function organizeInventory(items: InventoryItem[]): InventoryItem[] {
  const rarityRank = (r: Rarity) => {
    const i = RARITY_ORDER.indexOf(r as (typeof RARITY_ORDER)[number]);
    return i >= 0 ? i : 0;
  };

  return [...items].sort((a, b) => {
    if (a.type === 'gear' && b.type === 'gear') {
      const rd = rarityRank(b.rarity) - rarityRank(a.rarity);
      if (rd !== 0) return rd;
      if (b.level !== a.level) return b.level - a.level;
      if (a.slot !== b.slot) return a.slot.localeCompare(b.slot);
      return a.id.localeCompare(b.id);
    }
    if (a.type === 'material' && b.type === 'material') {
      const rd = rarityRank(b.rarity) - rarityRank(a.rarity);
      if (rd !== 0) return rd;
      return a.materialKey.localeCompare(b.materialKey);
    }
    if (a.type === 'contract' && b.type === 'contract') {
      return a.speciesId.localeCompare(b.speciesId);
    }
    const order = { gear: 0, material: 1, contract: 2, chest: 3 };
    return (order[a.type] ?? 9) - (order[b.type] ?? 9);
  });
}

export function addGearOrMaterial(
  save: SaveSnapshot,
  item: GearItem | MaterialItem
): { save: SaveSnapshot } | { error: string } {
  const limits = getInventoryLimits(save);
  if (countGearAndMaterials(save) >= limits.gearMaterialCapacity) {
    return { error: 'inventory_full' };
  }
  return { save: { ...save, inventory: [...save.inventory, item] } };
}

export function addContract(
  save: SaveSnapshot,
  item: Extract<InventoryItem, { type: 'contract' }>
): { save: SaveSnapshot } {
  return { save: { ...save, inventory: [...save.inventory, item] } };
}

export function addChestToSlots(
  save: SaveSnapshot,
  chestId: string
): { save: SaveSnapshot; chest?: ChestItem } | { error: string } {
  const limits = getInventoryLimits(save);
  const slots = ensureChestSlotsArray(save);
  const emptyIdx = slots.findIndex((s) => s === null);
  if (emptyIdx < 0) return { error: 'chest_slots_full' };

  const chest: ChestItem = {
    id: uuid(),
    type: 'chest',
    chestId,
  };
  slots[emptyIdx] = chest;
  return { save: { ...save, chestSlots: slots }, chest };
}

export function migrateSave(snapshot: SaveSnapshot): SaveSnapshot {
  let save = { ...snapshot };
  const limits = getInventoryLimits(save);

  if (!save.chestSlots) {
    save.chestSlots = Array.from({ length: limits.chestSlotCount }, () => null);
  } else {
    save.chestSlots = ensureChestSlotsArray(save);
  }

  if (!save.inventoryLockedIds) save.inventoryLockedIds = [];
  if (typeof save.ascensionCount !== 'number') save.ascensionCount = 0;

  if (!save.idleMode) save.idleMode = 'repeat';
  if (!save.lastClearedStageId) {
    save.lastClearedStageId = save.activeStageId ?? '1-1-normal';
  }

  // Recalcula o bônus stat_all a partir dos nós comprados (mantém saves
  // antigos consistentes quando os valores da árvore são rebalanceados).
  let statBonus = 0;
  for (const nodeId of save.covilRunesUnlocked ?? []) {
    const node = covilData.nodes.find((n) => n.nodeId === nodeId);
    if (node?.effect.type === 'stat_all' && typeof node.effect.value === 'number') {
      statBonus += node.effect.value;
    }
  }
  save.covilStatBonus = statBonus;

  const chestsInInv = save.inventory.filter((i) => i.type === 'chest') as ChestItem[];
  if (chestsInInv.length === 0) return save;

  let inv = save.inventory.filter((i) => i.type !== 'chest');
  let slots = [...save.chestSlots];
  let overflowGold = 0;

  for (const chest of chestsInInv) {
    const idx = slots.findIndex((s) => s === null);
    if (idx >= 0) {
      slots[idx] = chest;
    } else {
      overflowGold += inventoryConfig.chestOverflowGold;
    }
  }

  if (overflowGold > 0) {
    save = {
      ...save,
      currencies: { gold: save.currencies.gold + overflowGold },
    };
  }

  return { ...save, inventory: inv, chestSlots: slots };
}

export function normalizeSave(snapshot: SaveSnapshot): SaveSnapshot {
  return migrateSave(snapshot);
}

export function toggleInventoryLock(
  save: SaveSnapshot,
  itemId: string
): SaveSnapshot {
  const locked = new Set(save.inventoryLockedIds ?? []);
  if (locked.has(itemId)) locked.delete(itemId);
  else locked.add(itemId);
  return { ...save, inventoryLockedIds: [...locked] };
}
