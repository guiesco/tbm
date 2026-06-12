import { useState } from 'react';
import {
  cleanseGear,
  countMaterial,
  engraveRune,
  fuseItems,
  fuseMonsterContracts,
  getLabUnlockMilestones,
  getLabXpProgress,
  incubateContract,
  getContractActivationPreview,
  findMonsterBySpecies,
  normalizeMonster,
  isLabFunctionUnlocked,
  LAB_MAX_LEVEL,
  markGear,
  offerMaterial,
  recycleItem,
  sealContract,
  suggestFusionBatch,
  getGearSlot,
  getUnequippedGear,
  type InventoryItem,
  type SaveSnapshot,
} from '@tbm/game-runtime';
import {
  formatLootToast,
  formatNumber,
  gearSlotName,
  gearTypeName,
  rarityLabel,
  speciesName,
} from '../game/format';
import { GearTooltip } from './GearTooltip';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

type Tab = 'recycle' | 'fusion' | 'incubate' | 'forge' | 'offering' | 'monster_fusion' | 'progress';

const ERROR_MESSAGES: Record<string, string> = {
  item_not_found: 'Item não encontrado',
  contract_not_found: 'Contrato não encontrado',
  contracts_not_found: 'Contratos não encontrados',
  max_stars: 'Ascensão máxima (5★)',
  not_gear: 'Apenas gear pode ser reciclado',
  need_9_items: 'Precisa de 9 itens livres',
  no_fusable_rarity: 'Nenhuma raridade fundível (Lab ou quantidade)',
  same_rarity_required: 'Os 9 itens devem ter a mesma raridade',
  max_rarity: 'Raridade máxima atingida',
  invalid_items: 'Seleção inválida',
  already_marked: 'Item já está marcado',
  already_engraved: 'Item já tem runa',
  already_sealed: 'Contrato já está selado',
  uncommon_or_higher_required: 'Requer raridade Uncommon+',
  immortal_or_higher_required: 'Requer raridade Immortal+',
  not_offerable: 'Este material não pode ser oferendado',
};

function describeError(error: string): string {
  if (ERROR_MESSAGES[error]) return ERROR_MESSAGES[error];
  const lab = error.match(/^lab_level_(\d+)_required$/);
  if (lab) return `Lab nível ${lab[1]} necessário`;
  const mat = error.match(/^material_(\w+)_required$/);
  if (mat) return `Material necessário: ${mat[1].replace(/_/g, ' ')}`;
  return error;
}

function findAddedItem(before: SaveSnapshot, after: SaveSnapshot): InventoryItem | undefined {
  const beforeIds = new Set(before.inventory.map((i) => i.id));
  return after.inventory.find((i) => !beforeIds.has(i.id));
}

function fusionResultToast(before: SaveSnapshot, after: SaveSnapshot): string {
  const item = findAddedItem(before, after);
  return item ? formatLootToast(0, item) : 'Fusão concluída!';
}

export function LabPanel({ save, onUpdate, onToast }: Props) {
  const [tab, setTab] = useState<Tab>('recycle');
  const [fusionIds, setFusionIds] = useState<string[]>([]);
  const [monsterFusionIds, setMonsterFusionIds] = useState<string[]>([]);
  const [forgeId, setForgeId] = useState<string | null>(null);
  const gears = getUnequippedGear(save);
  const contracts = save.inventory.filter((i) => i.type === 'contract');

  const apply = (r: SaveSnapshot | { error: string }, successMsg: string) => {
    if ('error' in r) onToast?.(describeError(r.error));
    else {
      onUpdate(r);
      onToast?.(successMsg);
    }
  };

  const labProgress = getLabXpProgress(save.labXp, save.labLevel);
  const milestones = getLabUnlockMilestones();
  const nextMilestone = milestones.find((m) => m.level > save.labLevel);

  const tabs: Array<{ id: Tab; label: string; unlocked: boolean }> = [
    { id: 'recycle', label: '♻', unlocked: true },
    { id: 'fusion', label: '⚗', unlocked: true },
    { id: 'incubate', label: '🥚', unlocked: isLabFunctionUnlocked(save, 'incubate') },
    { id: 'forge', label: '🔨', unlocked: isLabFunctionUnlocked(save, 'mark') },
    { id: 'offering', label: '🔥', unlocked: isLabFunctionUnlocked(save, 'offering') },
    { id: 'monster_fusion', label: '🧬', unlocked: save.labLevel >= 30 },
    { id: 'progress', label: '📊', unlocked: true },
  ];

  const tabTitle: Record<Tab, string> = {
    recycle: 'Reciclagem',
    fusion: 'Fusão 9→1',
    incubate: 'Incubação (Lab 3+)',
    forge: 'Forja: marca, limpeza, runa, selo',
    offering: 'Oferenda (Lab 8+)',
    monster_fusion: 'Fusão de Monstros (Lab 30+)',
    progress: 'Progresso do Lab',
  };

  return (
    <div className="panel-list">
      <div className="tab-row">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'active' : ''}
            disabled={!t.unlocked}
            title={tabTitle[t.id]}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab !== 'progress' && (
        <p className="panel-hint">
          Lab Lv{save.labLevel} — {tabTitle[tab]}
        </p>
      )}

      {tab === 'progress' && (
        <>
          <div className="lab-progress-header">
            <span className="lab-progress-level">Lab Lv{save.labLevel}</span>
            {save.labLevel < LAB_MAX_LEVEL ? (
              <span className="panel-hint">
                → Lv{save.labLevel + 1}
              </span>
            ) : (
              <span className="panel-hint lab-max">Nível máximo</span>
            )}
          </div>
          <div className="progress-row" title="XP até o próximo nível do Lab">
            <span>XP</span>
            <div className="progress-track">
              <div className="progress-fill lab" style={{ width: `${labProgress.pct}%` }} />
            </div>
            <span>
              {labProgress.xpToNext > 0
                ? `${formatNumber(labProgress.xpInLevel)}/${formatNumber(labProgress.xpToNext)}`
                : 'MAX'}
            </span>
          </div>
          {nextMilestone && (
            <p className="panel-hint lab-next-unlock">
              Próximo: Lv{nextMilestone.level} — {nextMilestone.items.map((i) => i.label).join(', ')}
            </p>
          )}
          <hr />
          <p className="panel-hint">Desbloqueios por nível</p>
          <div className="panel-scroll lab-milestones">
            {milestones.map((m) => {
              const unlocked = save.labLevel >= m.level;
              const isNext = !unlocked && m.level === nextMilestone?.level;
              return (
                <div
                  key={m.level}
                  className={`lab-milestone ${unlocked ? 'unlocked' : ''} ${isNext ? 'next' : ''}`}
                >
                  <span className="lab-milestone-level">
                    {unlocked ? '✓' : isNext ? '→' : '○'} Lv{m.level}
                  </span>
                  <span className="lab-milestone-items">
                    {m.items.map((i) => i.label).join(' · ')}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'recycle' && (
        <div className="panel-scroll">
          {gears.length === 0 && <p className="panel-hint">Nenhum gear no inventário</p>}
          {gears.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`panel-btn rarity-${g.rarity}`}
              onClick={() => {
                const goldBefore = save.currencies.gold;
                const r = recycleItem(save, g.id);
                if ('error' in r) onToast?.(describeError(r.error));
                else {
                  onUpdate(r);
                  onToast?.(formatLootToast(r.currencies.gold - goldBefore));
                }
              }}
            >
              <GearTooltip gear={g}>
                <span>
                  ♻ {rarityLabel(g.rarity)} {gearTypeName(g.gearType)} Nv{g.itemLevel}
                </span>
              </GearTooltip>
            </button>
          ))}
        </div>
      )}

      {tab === 'fusion' && (
        <>
          <p className="panel-hint">Selecionados: {fusionIds.length}/9</p>
          <button
            type="button"
            className="panel-btn"
            onClick={() => {
              const r = suggestFusionBatch(save, { lockedIds: save.inventoryLockedIds });
              if ('error' in r) {
                onToast?.(describeError(r.error));
                return;
              }
              setFusionIds(r.itemIds);
            }}
          >
            Auto-preencher
          </button>
          <div className="panel-scroll">
            {gears.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`panel-btn rarity-${g.rarity} ${fusionIds.includes(g.id) ? 'active' : ''}`}
                onClick={() => {
                  setFusionIds((ids) =>
                    ids.includes(g.id) ? ids.filter((x) => x !== g.id) : ids.length < 9 ? [...ids, g.id] : ids
                  );
                }}
                >
                  <GearTooltip gear={g}>
                    <span>
                      {rarityLabel(g.rarity)} {gearTypeName(g.gearType)} ({gearSlotName(getGearSlot(g))}) Nv{g.itemLevel}
                    </span>
                  </GearTooltip>
                </button>
            ))}
          </div>
          <button
            type="button"
            className="panel-btn primary"
            disabled={fusionIds.length !== 9}
            onClick={() => {
              const r = fuseItems(save, fusionIds);
              if ('error' in r) onToast?.(describeError(r.error));
              else {
                setFusionIds([]);
                onUpdate(r);
                onToast?.(fusionResultToast(save, r));
              }
            }}
          >
            Fundir 9 itens
          </button>
        </>
      )}

      {tab === 'incubate' && (
        <>
          <p className="panel-hint">
            Contrato + 🥚 ovo ({countMaterial(save, 'incubate_egg')}) → desbloqueia (0★, nv.5) ou +1★.
            Arcana+ também consome Pedra de Alfa ({countMaterial(save, 'pedra_alfa')}).
          </p>
          <div className="panel-scroll">
            {contracts.length === 0 && <p className="panel-hint">Nenhum contrato</p>}
            {contracts.map((c) => {
              if (c.type !== 'contract') return null;
              const preview = getContractActivationPreview(save, c.speciesId);
              const actionLabel =
                preview === 'create'
                  ? 'Desbloquear'
                  : preview === 'ascend'
                    ? 'Ascender'
                    : 'Máx. ★';
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`panel-btn rarity-${c.rarity}`}
                  disabled={preview === 'max_stars'}
                  onClick={() => {
                    const before = preview;
                    const r = incubateContract(save, c.id);
                    if ('error' in r) {
                      onToast?.(ERROR_MESSAGES[r.error] ?? r.error);
                      return;
                    }
                    onUpdate(r);
                    if (before === 'create') {
                      onToast?.(`${speciesName(c.speciesId)} incubado (0★, nv.5)!`);
                    } else {
                      const m = findMonsterBySpecies(r, c.speciesId);
                      const stars = m ? normalizeMonster(m).stars : 0;
                      onToast?.(`${speciesName(c.speciesId)} ascendeu para ${stars}★!`);
                    }
                  }}
                >
                  🥚 {actionLabel} {speciesName(c.speciesId)} ({rarityLabel(c.rarity)})
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === 'forge' && (
        <>
          <p className="panel-hint">
            ✦ spore {countMaterial(save, 'mark_spore')} · 💧 gel {countMaterial(save, 'slime_gel')} ·
            ◆ void {countMaterial(save, 'void_shard')} · ᚱ ichor {countMaterial(save, 'rune_ichor')} ·
            ❖ dust {countMaterial(save, 'seal_dust')}
          </p>
          <div className="panel-scroll">
            {gears.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`panel-btn rarity-${g.rarity} ${forgeId === g.id ? 'active' : ''}`}
                onClick={() => setForgeId(forgeId === g.id ? null : g.id)}
              >
                <GearTooltip gear={g}>
                  <span>
                    {g.marked ? '✦ ' : ''}
                    {g.runeEngraved ? 'ᚱ ' : ''}
                    {rarityLabel(g.rarity)} {gearTypeName(g.gearType)} Nv{g.itemLevel}
                  </span>
                </GearTooltip>
              </button>
            ))}
            {contracts.map((c) => {
              if (c.type !== 'contract') return null;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`panel-btn rarity-${c.rarity} ${forgeId === c.id ? 'active' : ''}`}
                  onClick={() => setForgeId(forgeId === c.id ? null : c.id)}
                >
                  {c.sealed ? '❖ ' : ''}Contrato {speciesName(c.speciesId)} ({rarityLabel(c.rarity)})
                </button>
              );
            })}
          </div>
          {forgeId && (
            <div className="forge-actions">
              {save.inventory.find((i) => i.id === forgeId)?.type === 'gear' ? (
                <>
                  <button
                    type="button"
                    className="panel-btn"
                    title="Marca: +10% stats (mark_spore, uncommon+)"
                    onClick={() => apply(markGear(save, forgeId), 'Item marcado (+10%)!')}
                  >
                    ✦ Marcar
                  </button>
                  <button
                    type="button"
                    className="panel-btn"
                    title="Limpeza: reroll de stats (slime_gel ×2 / void_shard)"
                    onClick={() => apply(cleanseGear(save, forgeId), 'Stats rerolados!')}
                  >
                    💧 Limpar
                  </button>
                  <button
                    type="button"
                    className="panel-btn"
                    title="Runa: bônus flat permanente (rune_ichor, immortal+)"
                    onClick={() => apply(engraveRune(save, forgeId), 'Runa gravada!')}
                  >
                    ᚱ Runa
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="panel-btn"
                  title="Selo: prepara contrato Arcana+ para exportação (seal_dust)"
                  onClick={() => apply(sealContract(save, forgeId), 'Contrato selado!')}
                >
                  ❖ Selar
                </button>
              )}
            </div>
          )}
        </>
      )}

      {tab === 'offering' && (
        <>
          <p className="panel-hint">Queime materiais em troca de gold:</p>
          <div className="panel-scroll">
            {(
              [
                ['offering_coin_common', 'Moeda comum', 750],
                ['offering_coin_legendary', 'Moeda lendária', 7500],
                ['covil_shard', 'Fragmento do Covil', 1500],
                ['void_shard', 'Fragmento do Vazio', 3000],
              ] as const
            ).map(([key, label, gold]) => {
              const count = countMaterial(save, key);
              return (
                <button
                  key={key}
                  type="button"
                  className="panel-btn"
                  disabled={count === 0}
                  onClick={() => apply(offerMaterial(save, key), `+${gold} gold!`)}
                >
                  🔥 {label} ×{count} → {gold}g
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === 'monster_fusion' && (
        <>
          <p className="panel-hint">
            2 contratos Immortal+ → 1 contrato. fusion_core ({countMaterial(save, 'fusion_core')})
            garante +1 raridade (senão 15%).
          </p>
          <div className="panel-scroll">
            {contracts.map((c) => {
              if (c.type !== 'contract') return null;
              const selected = monsterFusionIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`panel-btn rarity-${c.rarity} ${selected ? 'active' : ''}`}
                  onClick={() => {
                    setMonsterFusionIds((ids) => {
                      if (ids.includes(c.id)) return ids.filter((x) => x !== c.id);
                      if (ids.length < 2) return [...ids, c.id];
                      return ids;
                    });
                  }}
                >
                  {speciesName(c.speciesId)} ({rarityLabel(c.rarity)})
                </button>
              );
            })}
          </div>
          <div className="forge-actions">
            <button
              type="button"
              className="panel-btn primary"
              disabled={monsterFusionIds.length !== 2}
              onClick={() => {
                const [a, b] = monsterFusionIds;
                if (!a || !b) return;
                const r = fuseMonsterContracts(save, a, b);
                if ('error' in r) onToast?.(describeError(r.error));
                else {
                  setMonsterFusionIds([]);
                  onUpdate(r);
                  onToast?.(fusionResultToast(save, r));
                }
              }}
            >
              Fundir
            </button>
            <button
              type="button"
              className="panel-btn"
              disabled={monsterFusionIds.length !== 2 || countMaterial(save, 'fusion_core') === 0}
              title="Consome 1 fusion_core e garante o upgrade de raridade"
              onClick={() => {
                const [a, b] = monsterFusionIds;
                if (!a || !b) return;
                const r = fuseMonsterContracts(save, a, b, { useFusionCore: true });
                if ('error' in r) onToast?.(describeError(r.error));
                else {
                  setMonsterFusionIds([]);
                  onUpdate(r);
                  onToast?.(fusionResultToast(save, r));
                }
              }}
            >
              Fundir c/ core
            </button>
          </div>
        </>
      )}
    </div>
  );
}
