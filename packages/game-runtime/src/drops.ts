import { balanceConfig, chestLootTables, dropTables } from './data.js';
import {
  createGearItem,
  flattenGearStats,
  pickGearType,
  rollGearBaseStats,
} from './gear.js';
import {
  addChestToSlots,
  addContract,
  addGearOrMaterial,
  getInventoryLimits,
} from './inventory.js';
import { RARITY_ORDER } from './progression.js';
import type { GearItem, InventoryItem, Rarity, SaveSnapshot, SpeciesId } from './types.js';

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

type DropEntry = Record<string, unknown>;

function pickEntry(entries: DropEntry[], rng: () => number): DropEntry {
  const total = entries.reduce((s, e) => s + (e.weight as number), 0);
  let roll = rng() * total;
  for (const e of entries) {
    roll -= e.weight as number;
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1];
}

function filterKillEntries(entries: DropEntry[]): DropEntry[] {
  const filtered = entries.filter(
    (e) => e.dropType === 'gold' || e.dropType === 'chest'
  );
  return filtered.length > 0 ? filtered : [{ weight: 1000, dropType: 'gold', goldMin: 3, goldMax: 8 }];
}

function synthesizeKillTable(tableId: string): DropEntry[] {
  const m = tableId.match(/^drop_act(\d+)_s(\d+)_(\w+)$/);
  const act = m ? parseInt(m[1], 10) : 1;
  const stage = m ? parseInt(m[2], 10) : 1;
  const diff = m?.[3] ?? 'normal';
  const isBoss = stage === 10;
  const diffMult =
    diff === 'torment' ? 2 : diff === 'hell' ? 1.6 : diff === 'nightmare' ? 1.25 : 1;
  const bc = balanceConfig;
  const goldMin = Math.floor(
    (bc.goldPerKillBase + stage * bc.goldPerKillPerStage + act * bc.goldPerKillPerAct) * diffMult
  );
  const goldMax = Math.floor(
    (bc.goldPerKillMaxBase + stage * bc.goldPerKillMaxPerStage + act * bc.goldPerKillMaxPerAct) *
    diffMult
  );
  const chestId = isBoss
    ? diff === 'torment' && act === 3
      ? 'chest_boss_act3_torment'
      : `chest_boss_act${act}`
    : 'chest_common';
  const chestWeight = isBoss ? 300 : 120 + stage * 15;
  return [
    { weight: 1000 - chestWeight, dropType: 'gold', goldMin, goldMax },
    { weight: chestWeight, dropType: 'chest', chestId },
  ];
}

function getKillEntries(tableId: string): DropEntry[] {
  const table = dropTables.tables.find((t) => t.id === tableId);
  const entries = table?.entries ?? synthesizeKillTable(tableId);
  return filterKillEntries(entries);
}

function getChestLootEntries(chestId: string): DropEntry[] {
  const table = chestLootTables.tables.find((t) => t.id === chestId);
  const entries = table?.entries ?? [
    { weight: 1000, dropType: 'gear', rarityMin: 'common', rarityMax: 'uncommon', levelBracket: '1-10' },
  ];
  return entries.filter((e) => e.dropType !== 'gold');
}

function rarityIndex(r: string): number {
  const i = RARITY_ORDER.indexOf(r as (typeof RARITY_ORDER)[number]);
  return i >= 0 ? i : 0;
}

function pickRarity(min: string, max: string, rng: () => number): Rarity {
  const lo = rarityIndex(min);
  const hi = rarityIndex(max);
  const idx = lo + Math.floor(rng() * (hi - lo + 1));
  return RARITY_ORDER[Math.min(idx, RARITY_ORDER.length - 1)] as Rarity;
}

/** @deprecated Use rollGearBaseStats via createGearItem. */
export function rollGearStats(
  itemLevel: number,
  rarity: string,
  rng: () => number,
  gearType?: GearItem['gearType']
) {
  const type = gearType ?? pickGearType(rng);
  return flattenGearStats({
    baseStats: rollGearBaseStats(type, itemLevel, rarity, rng),
  });
}

function parseLevelBracket(bracket: string | undefined, rng: () => number): number {
  if (!bracket) return 1 + Math.floor(rng() * 5);
  const m = bracket.match(/(\d+)-(\d+)/);
  if (!m) return 1;
  const min = parseInt(m[1], 10);
  const max = parseInt(m[2], 10);
  return min + Math.floor(rng() * (max - min + 1));
}

async function devGeneSeed(speciesId: string, rarity: string): Promise<string> {
  const data = new TextEncoder().encode(`${speciesId}:${rarity}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

function applyLootEntry(
  save: SaveSnapshot,
  entry: DropEntry,
  rng: () => number
): Promise<{ save: SaveSnapshot; gold: number; item?: InventoryItem; message?: string; error?: string }> {
  const type = entry.dropType as string;

  if (type === 'gold') {
    const min = (entry.goldMin as number) ?? 1;
    const max = (entry.goldMax as number) ?? min;
    const gold = min + Math.floor(rng() * (max - min + 1));
    return Promise.resolve({
      save: {
        ...save,
        currencies: { gold: save.currencies.gold + gold },
        sessionGold: save.sessionGold + gold,
      },
      gold,
    });
  }

  if (type === 'gear') {
    const rarity = pickRarity(
      (entry.rarityMin as string) ?? 'common',
      (entry.rarityMax as string) ?? 'common',
      rng
    );
    const itemLevel = parseLevelBracket(entry.levelBracket as string | undefined, rng);
    const gearTypePool = entry.gearTypePool as string[] | undefined;
    console.log("🚀 ~ applyLootEntry ~ gearTypePool:", gearTypePool)
    const item = createGearItem({
      rarity,
      itemLevel,
      gearTypePool,
      rng,
    });
    const added = addGearOrMaterial(save, item);
    if ('error' in added) {
      return Promise.resolve({ save, gold: 0, error: added.error, message: 'Inventário cheio!' });
    }
    return Promise.resolve({ save: added.save, gold: 0, item });
  }

  if (type === 'material') {
    const item: InventoryItem = {
      id: uuid(),
      type: 'material',
      materialKey: (entry.materialKey as string) ?? 'slime_gel',
      rarity: pickRarity(
        (entry.rarityMin as string) ?? 'common',
        (entry.rarityMax as string) ?? 'common',
        rng
      ),
      count: 1 + Math.floor(rng() * 3),
    };
    const added = addGearOrMaterial(save, item);
    if ('error' in added) {
      return Promise.resolve({
        save,
        gold: 0,
        error: added.error,
        message: 'Inventário de materiais cheio!',
      });
    }
    return Promise.resolve({ save: added.save, gold: 0, item });
  }

  if (type === 'monster_contract') {
    const pool = (entry.speciesPool as string[]) ?? ['bulwark'];
    const speciesId = pool[Math.floor(rng() * pool.length)] as SpeciesId;
    const rarity = pickRarity(
      (entry.rarityMin as string) ?? 'immortal',
      (entry.rarityMax as string) ?? 'immortal',
      rng
    );
    return devGeneSeed(speciesId, rarity).then((geneSeed) => {
      const item: InventoryItem = {
        id: uuid(),
        type: 'contract',
        speciesId,
        rarity,
        geneSeed,
      };
      const added = addContract(save, item);
      if ('error' in added) {
        return {
          save,
          gold: 0,
          error: added.error,
          message: 'Inventário de contratos cheio!',
        };
      }
      return {
        save: added.save,
        gold: 0,
        item,
        message: 'Contrato no inventário!',
      };
    });
  }

  return Promise.resolve({ save, gold: 0 });
}

export async function rollKillDrop(
  save: SaveSnapshot,
  dropTableId: string,
  rng: () => number,
  dropRatePermille = 1000,
  chestDropBonusPermille = 0
): Promise<{
  save: SaveSnapshot;
  item?: InventoryItem;
  gold: number;
  message?: string;
}> {
  const effectiveRate = Math.min(1000, dropRatePermille + chestDropBonusPermille);
  if (rng() * 1000 >= effectiveRate) {
    return { save, gold: 0 };
  }

  const entry = pickEntry(getKillEntries(dropTableId), rng);
  const type = entry.dropType as string;

  if (type === 'chest') {
    const chestId = (entry.chestId as string) ?? 'chest_common';
    const added = addChestToSlots(save, chestId);
    if ('error' in added) {
      return { save, gold: 0, message: 'Slots de baú cheios!' };
    }
    return {
      save: added.save,
      gold: 0,
      item: added.chest,
      message: 'Baú obtido!',
    };
  }

  return applyLootEntry(save, entry, rng);
}

export async function openChest(
  save: SaveSnapshot,
  chestInstanceId: string,
  rng: () => number = Math.random
): Promise<
  | { save: SaveSnapshot; gold: number; item?: InventoryItem; message?: string }
  | { error: string; message?: string }
> {
  const slots = [...save.chestSlots];
  const idx = slots.findIndex((c) => c?.id === chestInstanceId);
  if (idx < 0 || !slots[idx]) return { error: 'no_chest' };

  const chest = slots[idx]!;
  slots[idx] = null;

  let nextSave: SaveSnapshot = { ...save, chestSlots: slots };
  const entry = pickEntry(getChestLootEntries(chest.chestId), rng);
  const result = await applyLootEntry(nextSave, entry, rng);

  if (result.error === 'inventory_full') {
    slots[idx] = chest;
    return { error: 'inventory_full', message: result.message };
  }

  return {
    save: result.save,
    gold: result.gold,
    item: result.item,
    message: result.message,
  };
}

export function grantBossChest(
  save: SaveSnapshot,
  chestId: string
): { save: SaveSnapshot; message?: string } {
  const added = addChestToSlots(save, chestId);
  if ('error' in added) {
    return {
      save: {
        ...save,
        currencies: {
          gold: save.currencies.gold + 50,
        },
      },
      message: 'Baú de boss — slots cheios (+50 gold)',
    };
  }
  return { save: added.save, message: 'Baú de boss!' };
}
