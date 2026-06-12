import gearTypesJson from '@tbm/game-data/data/gear-types.json' with { type: 'json' };
import { balanceConfig, speciesData } from './data.js';
import type { GearItem, GearSlot, GearType, Rarity, SpeciesId, StatModifier } from './types.js';

export const gearTypesData = gearTypesJson as {
  types: Record<
    GearType,
    { slot: GearSlot; tags: string[]; statProfile: 'weapon' | 'armor' | 'accessory' }
  >;
  statProfiles: Record<string, { stats: string[] }>;
};

export const GEAR_TYPES = Object.keys(gearTypesData.types) as GearType[];

const GEAR_TYPES_BY_SLOT: Record<GearSlot, GearType[]> = {
  weapon: [],
  armor: [],
  accessory: [],
};

for (const [type, def] of Object.entries(gearTypesData.types)) {
  GEAR_TYPES_BY_SLOT[def.slot].push(type as GearType);
}

const LEGACY_SLOT_DEFAULT: Record<GearSlot, GearType> = {
  weapon: 'claw',
  armor: 'shell',
  accessory: 'amulet',
};

export interface FlatGearStats {
  attackDamage?: number;
  maxHp?: number;
  armor?: number;
}

export function getGearTypeDef(gearType: GearType) {
  return gearTypesData.types[gearType];
}

export function getGearSlot(gear: Pick<GearItem, 'gearType'>): GearSlot {
  return getGearTypeDef(gear.gearType).slot;
}

export function getGearTypeTags(gearType: GearType): string[] {
  return getGearTypeDef(gearType).tags;
}

export function flattenGearStats(gear: Pick<GearItem, 'baseStats'>): FlatGearStats {
  const out: FlatGearStats = {};
  for (const mod of gear.baseStats) {
    if (mod.modType !== 'flat') continue;
    const key = mod.stat as keyof FlatGearStats;
    if (key === 'attackDamage' || key === 'maxHp' || key === 'armor') {
      out[key] = (out[key] ?? 0) + mod.value;
    }
  }
  return out;
}

export function gearStatScore(gear: GearItem): number {
  const s = flattenGearStats(gear);
  return (s.attackDamage ?? 0) + (s.maxHp ?? 0) * 0.5 + (s.armor ?? 0) * 0.5;
}

function statScale(itemLevel: number, rarity: string): number {
  const cfg = balanceConfig.gearDropStats;
  return (1 + itemLevel * cfg.levelScale) * (cfg.rarityMultiplier[rarity] ?? 1);
}

function rollFlat(
  base: number,
  spread: number,
  scale: number,
  rng: () => number,
  mult = 1
): number {
  return Math.max(1, Math.floor((base + rng() * spread) * scale * mult));
}

/** Gera baseStats conforme o perfil do gearType (arma → ATK, armadura → armor+HP, etc.). */
export function rollGearBaseStats(
  gearType: GearType,
  itemLevel: number,
  rarity: string,
  rng: () => number
): StatModifier[] {
  const profile = getGearTypeDef(gearType).statProfile;
  const cfg = balanceConfig.gearDropStats;
  const scale = statScale(itemLevel, rarity);
  const stats: StatModifier[] = [];

  if (profile === 'weapon') {
    stats.push({
      stat: 'attackDamage',
      modType: 'flat',
      value: rollFlat(cfg.attackBase, cfg.attackSpread, scale, rng),
      source: 'item',
    });
    return stats;
  }

  if (profile === 'armor') {
    stats.push({
      stat: 'armor',
      modType: 'flat',
      value: rollFlat(cfg.armorBase, cfg.armorSpread, scale, rng),
      source: 'item',
    });
    stats.push({
      stat: 'maxHp',
      modType: 'flat',
      value: rollFlat(cfg.hpBase, cfg.hpSpread, scale, rng),
      source: 'item',
    });
    return stats;
  }

  stats.push({
    stat: 'maxHp',
    modType: 'flat',
    value: rollFlat(cfg.hpBase, cfg.hpSpread, scale, rng, 0.7),
    source: 'item',
  });
  if (rng() < cfg.accessoryArmorChance) {
    stats.push({
      stat: 'armor',
      modType: 'flat',
      value: rollFlat(cfg.armorBase, cfg.armorSpread, scale, rng, 0.5),
      source: 'item',
    });
  }
  return stats;
}

export function levelBracketFor(itemLevel: number): string {
  const brackets = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75],
    [76, 90],
    [91, 100],
  ] as const;
  for (const [min, max] of brackets) {
    if (itemLevel >= min && itemLevel <= max) return `${min}-${max}`;
  }
  return '1-15';
}

export function pickGearType(rng: () => number, pool?: string[]): GearType {
  if (pool && pool.length > 0) {
    const valid = pool.filter((t): t is GearType => t in gearTypesData.types);
    if (valid.length > 0) {
      return valid[Math.floor(rng() * valid.length)];
    }
  }
  const slots: GearSlot[] = ['weapon', 'armor', 'accessory'];
  const slot = slots[Math.floor(rng() * slots.length)];
  const types = GEAR_TYPES_BY_SLOT[slot];
  return types[Math.floor(rng() * types.length)];
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function createGearItem(params: {
  rarity: Rarity;
  itemLevel: number;
  gearType?: GearType;
  gearTypePool?: string[];
  rng: () => number;
  id?: string;
}): GearItem {
  const gearType = params.gearType ?? pickGearType(params.rng, params.gearTypePool);
  const tags = getGearTypeTags(gearType);
  return {
    id: params.id ?? uuid(),
    type: 'gear',
    gearType,
    rarity: params.rarity,
    itemLevel: params.itemLevel,
    baseStats: rollGearBaseStats(gearType, params.itemLevel, params.rarity, params.rng),
    allowedSpeciesTags: tags,
    proceduralKey: `${gearType}:${params.rarity}:${levelBracketFor(params.itemLevel)}:0`,
  };
}

export function getSpeciesAllowedGearTags(speciesId: SpeciesId): string[] {
  const species = speciesData.species.find((s) => s.id === speciesId);
  return species?.allowedGearTags ?? [];
}

/** Acessórios com tag universal equipam em qualquer espécie; demais exigem interseção de tags. */
export function canMonsterEquipGear(
  speciesId: SpeciesId,
  gear: Pick<GearItem, 'gearType' | 'allowedSpeciesTags'>
): boolean {
  const slot = getGearSlot(gear);
  const gearTags = gear.allowedSpeciesTags ?? getGearTypeTags(gear.gearType);
  if (slot === 'accessory' && gearTags.includes('universal')) return true;

  const speciesTags = getSpeciesAllowedGearTags(speciesId);
  return gearTags.some((tag) => speciesTags.includes(tag));
}

function statsMatchProfile(gearType: GearType, baseStats: StatModifier[]): boolean {
  const profile = getGearTypeDef(gearType).statProfile;
  const flat = flattenGearStats({ baseStats });
  if (profile === 'weapon') {
    return (flat.attackDamage ?? 0) > 0 && !flat.armor && !flat.maxHp;
  }
  if (profile === 'armor') {
    return (flat.armor ?? 0) > 0 && (flat.maxHp ?? 0) > 0 && !flat.attackDamage;
  }
  return (flat.maxHp ?? 0) > 0 && !flat.attackDamage;
}

function seededRng(seed: string): () => number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  return () => {
    h = (Math.imul(1103515245, h) + 12345) | 0;
    return ((h >>> 0) % 10000) / 10000;
  };
}

/** Converte saves antigos (slot/level/stats) para o schema gear-item. */
export function migrateLegacyGearItem(raw: Record<string, unknown>): GearItem {
  if (raw.gearType && Array.isArray(raw.baseStats)) {
    return raw as unknown as GearItem;
  }

  const slot = (raw.slot as GearSlot) ?? 'weapon';
  const gearType = (raw.gearType as GearType) ?? LEGACY_SLOT_DEFAULT[slot];
  const itemLevel = (raw.itemLevel as number) ?? (raw.level as number) ?? 1;
  const rarity = raw.rarity as Rarity;
  const legacyStats = raw.stats as FlatGearStats | undefined;

  let baseStats: StatModifier[] = [];
  if (legacyStats) {
    if (legacyStats.attackDamage) {
      baseStats.push({
        stat: 'attackDamage',
        modType: 'flat',
        value: legacyStats.attackDamage,
        source: 'item',
      });
    }
    if (legacyStats.maxHp) {
      baseStats.push({
        stat: 'maxHp',
        modType: 'flat',
        value: legacyStats.maxHp,
        source: 'item',
      });
    }
    if (legacyStats.armor) {
      baseStats.push({
        stat: 'armor',
        modType: 'flat',
        value: legacyStats.armor,
        source: 'item',
      });
    }
  }

  if (baseStats.length === 0 || !statsMatchProfile(gearType, baseStats)) {
    baseStats = rollGearBaseStats(
      gearType,
      itemLevel,
      rarity,
      seededRng(String(raw.id ?? 'legacy'))
    );
  }

  const tags = getGearTypeTags(gearType);
  return {
    id: raw.id as string,
    type: 'gear',
    gearType,
    rarity,
    itemLevel,
    baseStats,
    allowedSpeciesTags: (raw.allowedSpeciesTags as string[]) ?? tags,
    proceduralKey: raw.proceduralKey as string | undefined,
    marked: raw.marked as boolean | undefined,
    runeEngraved: raw.runeEngraved as boolean | undefined,
  };
}

export function boostGearStats(gear: GearItem, factor: number): GearItem {
  return {
    ...gear,
    baseStats: gear.baseStats.map((mod) => ({
      ...mod,
      value: Math.ceil(mod.value * factor),
    })),
  };
}

export function addFlatBonusToGearStats(
  gear: GearItem,
  bonuses: Partial<FlatGearStats>
): GearItem {
  const next = [...gear.baseStats];
  for (const [stat, bonus] of Object.entries(bonuses)) {
    if (bonus == null) continue;
    const idx = next.findIndex((m) => m.stat === stat);
    if (idx >= 0) {
      next[idx] = { ...next[idx], value: next[idx].value + bonus };
    } else {
      next.push({
        stat,
        modType: 'flat',
        value: bonus,
        source: 'item',
      });
    }
  }
  return { ...gear, baseStats: next };
}

export function fuseGearBaseStats(
  gears: GearItem[],
  outRarity: Rarity,
  rng: () => number
): { gearType: GearType; baseStats: StatModifier[] } {
  const typeCounts = new Map<GearType, number>();
  for (const g of gears) {
    typeCounts.set(g.gearType, (typeCounts.get(g.gearType) ?? 0) + 1);
  }
  let gearType = gears[0].gearType;
  let maxCount = 0;
  for (const [type, count] of typeCounts) {
    if (count > maxCount) {
      maxCount = count;
      gearType = type;
    }
  }

  const profile = getGearTypeDef(gearType).statProfile;
  const fusion = balanceConfig.fusionStats;
  const flats = gears.map(flattenGearStats);
  const avg = (key: keyof FlatGearStats) =>
    flats.reduce((s, f) => s + (f[key] ?? 0), 0) / flats.length;

  const scale = statScale(Math.max(...gears.map((g) => g.itemLevel)), outRarity);
  const baseStats: StatModifier[] = [];

  if (profile === 'weapon') {
    const val = Math.max(
      1,
      Math.floor(avg('attackDamage') * fusion.inputAverageWeight) +
        rollFlat(fusion.attackBase, fusion.attackSpread, 1, rng)
    );
    baseStats.push({ stat: 'attackDamage', modType: 'flat', value: val, source: 'item' });
  } else if (profile === 'armor') {
    const armorVal = Math.max(
      1,
      Math.floor(avg('armor') * fusion.inputAverageWeight) +
        rollFlat(fusion.attackBase, fusion.attackSpread, 1, rng, 0.6)
    );
    const hpVal = Math.max(
      1,
      Math.floor(avg('maxHp') * fusion.inputAverageWeight) +
        rollFlat(fusion.hpBase, fusion.hpSpread, 1, rng)
    );
    baseStats.push({ stat: 'armor', modType: 'flat', value: armorVal, source: 'item' });
    baseStats.push({ stat: 'maxHp', modType: 'flat', value: hpVal, source: 'item' });
  } else {
    const hpVal = Math.max(
      1,
      Math.floor(avg('maxHp') * fusion.inputAverageWeight) +
        rollFlat(fusion.hpBase, fusion.hpSpread, 1, rng, 0.7)
    );
    baseStats.push({ stat: 'maxHp', modType: 'flat', value: hpVal, source: 'item' });
    if (rng() < balanceConfig.gearDropStats.accessoryArmorChance) {
      const armorVal = Math.max(
        1,
        Math.floor(avg('armor') * fusion.inputAverageWeight) +
          rollFlat(balanceConfig.gearDropStats.armorBase, balanceConfig.gearDropStats.armorSpread, 1, rng, 0.5)
      );
      baseStats.push({ stat: 'armor', modType: 'flat', value: armorVal, source: 'item' });
    }
  }

  void scale;
  return { gearType, baseStats };
}
