import { useMemo, useState } from 'react';
import {
  equipGear,
  activateContract,
  getContractActivationPreview,
  findMonsterBySpecies,
  normalizeMonster,
  organizeInventory,
  countUnequippedGear,
  countMaterials,
  countContracts,
  getInventoryLimits,
  getEquippedGearIds,
  toggleInventoryLock,
  isInventoryItemNew,
  clearInventoryItemNew,
  clearInventoryItemsNew,
  getGearSlot,
  RARITY_ORDER,
  type MaterialItem,
  type SaveSnapshot,
} from '@tbm/game-runtime';
import {
  gearSlotName,
  gearTypeName,
  materialName,
  rarityLabel,
  speciesName,
} from '../game/format';
import { GearTooltip } from './GearTooltip';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

type Tab = 'gear' | 'material' | 'contract';

interface MaterialGroup {
  materialKey: string;
  totalCount: number;
  rarity: MaterialItem['rarity'];
  stackCount: number;
  newStackIds: string[];
}

function groupMaterials(items: MaterialItem[], newIds: Set<string>): MaterialGroup[] {
  const rarityRank = (r: MaterialItem['rarity']) => {
    const i = RARITY_ORDER.indexOf(r);
    return i >= 0 ? i : 0;
  };

  const groups = new Map<string, MaterialGroup>();
  for (const item of items) {
    const existing = groups.get(item.materialKey);
    if (existing) {
      existing.totalCount += item.count;
      existing.stackCount += 1;
      if (newIds.has(item.id)) existing.newStackIds.push(item.id);
      if (rarityRank(item.rarity) > rarityRank(existing.rarity)) {
        existing.rarity = item.rarity;
      }
      continue;
    }
    groups.set(item.materialKey, {
      materialKey: item.materialKey,
      totalCount: item.count,
      rarity: item.rarity,
      stackCount: 1,
      newStackIds: newIds.has(item.id) ? [item.id] : [],
    });
  }

  return [...groups.values()].sort((a, b) => {
    const rd = rarityRank(b.rarity) - rarityRank(a.rarity);
    if (rd !== 0) return rd;
    return a.materialKey.localeCompare(b.materialKey);
  });
}

export function InventoryPanel({ save, onUpdate, onToast }: Props) {
  const [tab, setTab] = useState<Tab>('gear');
  const [pendingEquipId, setPendingEquipId] = useState<string | null>(null);
  const limits = getInventoryLimits(save);
  const equippedIds = getEquippedGearIds(save);
  const locked = new Set(save.inventoryLockedIds ?? []);
  const newIds = new Set(save.inventoryNewIds ?? []);

  const pendingGear = pendingEquipId
    ? save.inventory.find((i) => i.id === pendingEquipId && i.type === 'gear')
    : null;

  const gearItems = useMemo(
    () =>
      organizeInventory(
        save.inventory.filter((i) => i.type === 'gear' && !equippedIds.has(i.id))
      ),
    [save.inventory, equippedIds]
  );

  const materialGroups = useMemo(
    () =>
      groupMaterials(
        save.inventory.filter((i): i is MaterialItem => i.type === 'material'),
        newIds
      ),
    [save.inventory, newIds]
  );

  const contractItems = useMemo(
    () => organizeInventory(save.inventory.filter((i) => i.type === 'contract')),
    [save.inventory]
  );

  const capacityHint =
    tab === 'gear'
      ? `${countUnequippedGear(save)}/${limits.gearCapacity} equipamentos`
      : tab === 'material'
        ? `${countMaterials(save)}/${limits.materialCapacity} stacks`
        : `${countContracts(save)}/${limits.contractCapacity} contratos`;

  if (pendingGear && pendingGear.type === 'gear') {
    return (
      <div className="panel-list">
        <p className="panel-hint">
          Equipar{' '}
          <GearTooltip gear={pendingGear}>
            <span className={`rarity-text-${pendingGear.rarity}`}>
              {rarityLabel(pendingGear.rarity)} — {gearTypeName(pendingGear.gearType)} Nv{pendingGear.itemLevel}
            </span>
          </GearTooltip>{' '}
          em qual monstro?
        </p>
        <button type="button" className="panel-btn small" onClick={() => setPendingEquipId(null)}>
          Voltar
        </button>
        <div className="scroll">
          {save.monsters.length === 0 && <p className="panel-hint">Nenhum monstro</p>}
          {save.monsters.map((m) => (
            <div key={m.instanceId} className="panel-row">
              <span>
                {speciesName(m.speciesId)} Lv{m.level}
                {save.formation.includes(m.instanceId) ? ' (Formação)' : ''}
              </span>
              <button
                type="button"
                className="panel-btn small"
                onClick={() => {
                  const r = equipGear(save, m.instanceId, pendingGear.id);
                  if ('error' in r) {
                    const msgs: Record<string, string> = {
                      invalid_gear: 'Item inválido',
                      monster_not_found: 'Monstro não encontrado',
                      gear_equipped_elsewhere: 'Item já equipado em outro monstro',
                      species_incompatible: 'Este monstro não pode usar este equipamento',
                    };
                    onToast?.(msgs[r.error] ?? r.error);
                  } else {
                    onUpdate(r);
                    onToast?.(`Equipado em ${speciesName(m.speciesId)}!`);
                    setPendingEquipId(null);
                  }
                }}
              >
                Equipar
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="panel-list">
      <p className="panel-hint">{capacityHint}</p>
      <div className="tab-row">
        <button type="button" className={tab === 'gear' ? 'active' : ''} onClick={() => setTab('gear')}>
          Gear
        </button>
        <button
          type="button"
          className={tab === 'material' ? 'active' : ''}
          onClick={() => setTab('material')}
        >
          Materiais
        </button>
        <button
          type="button"
          className={tab === 'contract' ? 'active' : ''}
          onClick={() => setTab('contract')}
        >
          Contratos
        </button>
      </div>
      <div className="scroll">
        {tab === 'gear' && gearItems.length === 0 && <p className="panel-hint">Vazio</p>}
        {tab === 'material' && materialGroups.length === 0 && <p className="panel-hint">Vazio</p>}
        {tab === 'contract' && contractItems.length === 0 && <p className="panel-hint">Vazio</p>}

        {tab === 'gear' &&
          gearItems.map((item) => (
            <div
              key={item.id}
              className={`panel-row ${locked.has(item.id) ? 'locked' : ''} rarity-${item.rarity}${
                isInventoryItemNew(save, item.id) ? ' inventory-new' : ''
              }`}
              onMouseEnter={() => {
                if (isInventoryItemNew(save, item.id)) {
                  onUpdate(clearInventoryItemNew(save, item.id));
                }
              }}
            >
              <span>
                <GearTooltip gear={item}>
                  <span className={`rarity-text-${item.rarity}`}>
                    {rarityLabel(item.rarity)} — {gearTypeName(item.gearType)} ({gearSlotName(getGearSlot(item))}) Nv{item.itemLevel}
                  </span>
                </GearTooltip>
                {isInventoryItemNew(save, item.id) ? (
                  <span className="inventory-new-badge">Novo</span>
                ) : null}
                {locked.has(item.id) ? ' 🔒' : ''}
              </span>
              <button
                type="button"
                className="panel-btn small"
                title="Alt+click para travar"
                onClick={(e) => {
                  if (e.altKey) {
                    onUpdate(toggleInventoryLock(save, item.id));
                    return;
                  }
                  if (save.monsters.length === 0) {
                    onToast?.('Nenhum monstro disponível');
                    return;
                  }
                  setPendingEquipId(item.id);
                }}
              >
                Equip
              </button>
            </div>
          ))}

        {tab === 'material' &&
          materialGroups.map((group) => (
            <div
              key={group.materialKey}
              className={`panel-row rarity-${group.rarity}${
                group.newStackIds.length > 0 ? ' inventory-new' : ''
              }`}
              onMouseEnter={() => {
                if (group.newStackIds.length > 0) {
                  onUpdate(clearInventoryItemsNew(save, group.newStackIds));
                }
              }}
            >
              <span className={`rarity-text-${group.rarity}`}>
                {materialName(group.materialKey)} ×{group.totalCount}
                {group.stackCount > 1 ? ` (${group.stackCount} pilhas)` : ''}
                {group.newStackIds.length > 0 ? (
                  <span className="inventory-new-badge">Novo</span>
                ) : null}
              </span>
            </div>
          ))}

        {tab === 'contract' &&
          contractItems.map((item) => (
            <div
              key={item.id}
              className={`panel-row rarity-${item.rarity}${
                isInventoryItemNew(save, item.id) ? ' inventory-new' : ''
              }`}
              onMouseEnter={() => {
                if (isInventoryItemNew(save, item.id)) {
                  onUpdate(clearInventoryItemNew(save, item.id));
                }
              }}
            >
              <span className={`rarity-text-${item.rarity}`}>
                Contrato {speciesName(item.speciesId)} ({rarityLabel(item.rarity)})
                {isInventoryItemNew(save, item.id) ? (
                  <span className="inventory-new-badge">Novo</span>
                ) : null}
              </span>
              <button
                type="button"
                className="panel-btn small"
                onClick={() => {
                  const preview = getContractActivationPreview(save, item.speciesId);
                  if (preview === 'max_stars') {
                    onToast?.(`${speciesName(item.speciesId)} já está em 5★`);
                    return;
                  }
                  const r = activateContract(save, item.id);
                  if ('error' in r) {
                    const msgs: Record<string, string> = {
                      contract_not_found: 'Contrato não encontrado',
                      species_locked: 'Espécie não desbloqueada',
                      max_stars: 'Ascensão máxima (5★)',
                    };
                    onToast?.(msgs[r.error] ?? r.error);
                  } else {
                    onUpdate(r);
                    if (preview === 'create') {
                      onToast?.(`${speciesName(item.speciesId)} desbloqueado (0★)!`);
                    } else {
                      const m = findMonsterBySpecies(r, item.speciesId);
                      const stars = m ? normalizeMonster(m).stars : 0;
                      onToast?.(`${speciesName(item.speciesId)} ascendeu para ${stars}★!`);
                    }
                  }
                }}
              >
                Ativar
              </button>
            </div>
          ))}
      </div>
      {tab === 'gear' && (
        <p className="panel-hint">Alt+click em Equip para travar item</p>
      )}
    </div>
  );
}
