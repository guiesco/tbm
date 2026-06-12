const RARITY_ORDER = [
  'common',
  'uncommon',
  'rare',
  'legendary',
  'immortal',
  'arcana',
  'beyond',
  'celestial',
  'divine',
  'cosmic',
] as const;

export type Rarity = (typeof RARITY_ORDER)[number];

export type MarketItem =
  | { kind: 'gear'; rarity: Rarity; hasEmptySockets: boolean; isEquipped: boolean }
  | { kind: 'material' }
  | { kind: 'monster_contract'; rarity: Rarity }
  | { kind: 'boss_key' }
  | { kind: 'offering_coin'; rarity: Rarity };

function rarityIndex(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}

export interface ListValidation {
  allowed: boolean;
  reason?: string;
}

export function canList(item: MarketItem): ListValidation {
  switch (item.kind) {
    case 'material':
    case 'boss_key':
      return { allowed: true };
    case 'offering_coin':
      return { allowed: rarityIndex(item.rarity) >= rarityIndex('rare') };
    case 'monster_contract':
      if (rarityIndex(item.rarity) < rarityIndex('immortal')) {
        return { allowed: false, reason: 'Contratos listáveis apenas Immortal+' };
      }
      return { allowed: true };
    case 'gear':
      if (item.isEquipped) {
        return { allowed: false, reason: 'Desequipe antes de listar' };
      }
      if (!item.hasEmptySockets) {
        return { allowed: false, reason: 'Esvazie todos os sockets' };
      }
      if (rarityIndex(item.rarity) < rarityIndex('immortal')) {
        return { allowed: false, reason: 'Gear listável apenas Immortal+ (Legendary raramente vale)' };
      }
      return { allowed: true };
    default:
      return { allowed: false, reason: 'Tipo desconhecido' };
  }
}

export function computeMarketScore(contract: {
  rarity: Rarity;
  traitRolls: Record<string, { tier: number }>;
  innatePassives: string[];
  speciesId: string;
}): number {
  const rarityWeight: Record<Rarity, number> = {
    common: 0,
    uncommon: 0,
    rare: 0,
    legendary: 0,
    immortal: 100,
    arcana: 200,
    beyond: 280,
    celestial: 360,
    divine: 440,
    cosmic: 500,
  };
  const traitSum = Object.values(contract.traitRolls).reduce((s, t) => s + t.tier * 10, 0);
  return (
    rarityWeight[contract.rarity] +
    traitSum +
    contract.innatePassives.length * 15
  );
}

/** Export genes-only: treino não incluído no payload Steam */
export function buildContractPayload(genes: {
  speciesId: string;
  rarity: Rarity;
  geneSeed: string;
  innatePassives: string[];
  traitRolls: Record<string, { tier: number; value: number }>;
  exportGeneration: number;
}) {
  return {
    ...genes,
    marketScore: computeMarketScore(genes),
  };
}
