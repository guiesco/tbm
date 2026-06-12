import {
  speciesData,
  flattenGearStats,
  getGearSlot,
  resolveEffectiveSkill,
  type GearItem,
  type InventoryItem,
  type SkillUpgradePick,
  type SkillUpgradeState,
} from '@tbm/game-runtime';
import { getSkillDef } from '@tbm/combat-engine';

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

export const GEAR_TYPE_LABELS: Record<string, string> = {
  claw: 'Garra',
  fang: 'Presa',
  shell: 'Casco',
  carapace: 'Carapaça',
  hide: 'Couro',
  gloves: 'Luvas',
  boots: 'Botas',
  amulet: 'Amuleto',
  ring: 'Anel',
  bracer: 'Bracelete',
  orb: 'Orbe',
  tome: 'Tomo',
  bolt: 'Virote',
  trap_core: 'Núcleo de Armadilha',
  stinger: 'Ferrão',
  helmet: 'Elmo',
  tail_guard: 'Guarda-cauda',
  nest_charm: 'Amuleto do Ninho',
  earring: 'Brinco',
  relic: 'Relíquia',
};

export function gearTypeName(gearType: string): string {
  return GEAR_TYPE_LABELS[gearType] ?? gearType.replace(/_/g, ' ');
}

export function formatGearStatParts(gear: GearItem): string {
  const stats = flattenGearStats(gear);
  const parts: string[] = [];
  if (stats.attackDamage != null) parts.push(`ATK ${formatNumber(stats.attackDamage)}`);
  if (stats.maxHp != null) parts.push(`HP ${formatNumber(stats.maxHp)}`);
  if (stats.armor != null) parts.push(`Armor ${formatNumber(stats.armor)}`);
  return parts.length > 0 ? parts.join(' · ') : 'Sem stats';
}

export function formatGearTooltipLines(gear: GearItem): string[] {
  const slot = getGearSlot(gear);
  const lines = [
    `${rarityLabel(gear.rarity)} — ${gearTypeName(gear.gearType)}`,
    `${gearSlotName(slot)} · Nv ${gear.itemLevel}`,
    formatGearStatParts(gear),
  ];
  if (gear.allowedSpeciesTags?.length) {
    const tags = gear.allowedSpeciesTags.filter((t) => t !== 'universal').join(', ');
    if (tags) lines.push(`Tags: ${tags}`);
  }
  if (gear.marked) lines.push('✦ Marcado (+10%)');
  if (gear.runeEngraved) lines.push('ᚱ Runa gravada');
  return lines;
}

/** Texto do toast ao abrir baú ou receber loot. */
export function formatLootToast(gold: number, item?: InventoryItem): string {
  if (item?.type === 'gear') {
    return `${rarityLabel(item.rarity)} — ${gearTypeName(item.gearType)} Nv${item.itemLevel}`;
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

const ELEMENT_LABELS: Record<string, string> = {
  physical: 'Físico',
  fire: 'Fogo',
  cold: 'Gelo',
  lightning: 'Raio',
  chaos: 'Caos',
  nature: 'Natureza',
};

const TARGET_LABELS: Record<string, string> = {
  front_enemy: 'Inimigo da frente',
  lowest_hp_enemy: 'Inimigo com menos HP',
  nearest_enemy: 'Inimigo mais próximo',
  all_enemies_in_range: 'Inimigos no alcance',
  all_enemies: 'Todos inimigos',
  front_player: 'Aliado da frente',
  lowest_hp_player: 'Aliado com menos HP',
  all_players_in_range: 'Aliados no alcance',
  self: 'Self',
};

export function skillName(id: string): string {
  for (const sp of speciesData.species) {
    const sk = sp.skills?.find((s) => s.id === id);
    if (sk && 'description' in sk && typeof sk.description === 'string') {
      const short = sk.description.split('—')[0]?.trim();
      if (short) return short;
    }
  }
  return id
    .replace(/^mob_|^boss_/g, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function skillTargetLabel(target: string): string {
  return TARGET_LABELS[target] ?? target.replace(/_/g, ' ');
}

export function elementLabel(element: string): string {
  return ELEMENT_LABELS[element] ?? element;
}

export function formatStars(stars: number, max = 5): string {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, max - stars));
}

export function formatSkillTooltipLines(
  skillId: string,
  upgradeState?: SkillUpgradeState
): string[] {
  const effective = resolveEffectiveSkill(skillId, upgradeState) ?? getSkillDef(skillId);
  if (!effective) return [skillName(skillId)];

  const lines = [skillName(skillId), elementLabel(effective.element)];

  if (effective.damageMultiplier > 0) {
    lines.push(`Dano: ×${effective.damageMultiplier.toFixed(2)} ATK`);
  }
  if (effective.healMultiplier) {
    lines.push(`Cura: ${(effective.healMultiplier * 100).toFixed(0)}% HP alvo`);
  }
  if (effective.cooldownSec > 0) {
    lines.push(`Recarga: ${effective.cooldownSec}s`);
  } else if (effective.auraMods?.length) {
    lines.push('Passiva (aura)');
  } else if (effective.damageMultiplier > 0) {
    lines.push('Ataque base');
  }

  lines.push(`Alvo: ${skillTargetLabel(effective.target)}`);

  if (effective.aoeRadius) {
    lines.push(`Raio AoE: ${effective.aoeRadius}`);
  }
  if (effective.auraMods?.length) {
    for (const a of effective.auraMods) {
      const pct = a.modType === 'flat' ? a.value : a.value * 100;
      const suffix = a.modType === 'flat' ? '' : '%';
      lines.push(`Aura ${a.stat}: +${pct.toFixed(0)}${suffix}`);
    }
  }

  if (upgradeState?.level) {
    lines.push(`Nível: ${upgradeState.level}/5`);
  }

  return lines;
}

export function skillUpgradePickFromOption(
  kind: string,
  stat?: string
): SkillUpgradePick {
  if (kind === 'auraMod' && stat) return { kind: 'auraMod', stat };
  if (kind === 'damageMultiplier') return { kind: 'damageMultiplier' };
  if (kind === 'cooldownSec') return { kind: 'cooldownSec' };
  if (kind === 'healMultiplier') return { kind: 'healMultiplier' };
  if (kind === 'target') return { kind: 'target' };
  return { kind: 'aoeRadius' };
}
