import { speciesData, type GearItem, type InventoryItem } from '@tbm/game-runtime';

/** Formata números grandes no padrão pt-BR (1.234.567). */
export function formatNumber(n: number): string {
  return Math.floor(n).toLocaleString('pt-BR');
}

export const RARITY_LABELS: Record<string, string> = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  legendary: 'Lendário',
  immortal: 'Imortal',
  arcana: 'Arcana',
  celestial: 'Celestial',
};

export function rarityLabel(rarity?: string): string {
  return RARITY_LABELS[rarity ?? 'common'] ?? rarity ?? 'Comum';
}

const MATERIAL_NAMES: Record<string, string> = {
  slime_gel: 'Gel de Slime',
  covil_shard: 'Fragmento do Covil',
  void_shard: 'Fragmento do Vazio',
  pedra_alfa: 'Pedra de Alfa',
  mark_spore: 'Esporo de Marca',
  rune_ichor: 'Icor Rúnico',
  seal_dust: 'Pó de Selo',
  incubate_egg: 'Ovo de Incubação',
  fusion_core: 'Núcleo de Fusão',
  offering_coin_common: 'Moeda de Oferenda',
  offering_coin_legendary: 'Moeda de Oferenda Lendária',
};

export function materialName(key: string): string {
  return MATERIAL_NAMES[key] ?? key.replace(/_/g, ' ');
}

export function speciesName(id: string): string {
  return speciesData.species.find((s) => s.id === id)?.name ?? id;
}

const GEAR_SLOT_NAMES: Record<string, string> = {
  weapon: 'Arma',
  armor: 'Armadura',
  accessory: 'Acessório',
};

export function gearSlotName(slot: string): string {
  return GEAR_SLOT_NAMES[slot] ?? slot;
}

export function formatGearStatParts(stats: GearItem['stats']): string {
  const parts: string[] = [];
  if (stats.attackDamage != null) parts.push(`ATK ${formatNumber(stats.attackDamage)}`);
  if (stats.maxHp != null) parts.push(`HP ${formatNumber(stats.maxHp)}`);
  if (stats.armor != null) parts.push(`Armor ${formatNumber(stats.armor)}`);
  return parts.length > 0 ? parts.join(' · ') : 'Sem stats';
}

export function formatGearTooltipLines(gear: GearItem): string[] {
  const lines = [
    `${rarityLabel(gear.rarity)} — ${gearSlotName(gear.slot)} Lv${gear.level}`,
    formatGearStatParts(gear.stats),
  ];
  if (gear.marked) lines.push('✦ Marcado (+10%)');
  if (gear.runeEngraved) lines.push('ᚱ Runa gravada');
  return lines;
}

/** Texto do toast ao abrir baú ou receber loot. */
export function formatLootToast(gold: number, item?: InventoryItem): string {
  if (item?.type === 'gear') {
    return `${rarityLabel(item.rarity)} — ${gearSlotName(item.slot)} Lv${item.level}`;
  }
  if (item?.type === 'material') {
    return `${materialName(item.materialKey)} ×${item.count}`;
  }
  if (item?.type === 'contract') {
    return `Contrato ${speciesName(item.speciesId)} (${rarityLabel(item.rarity)})`;
  }
  if (gold > 0) {
    return `+${formatNumber(gold)} gold`;
  }
  return 'Baú aberto!';
}
