import { useState } from 'react';
import {
  equipGear,
  activateContract,
  organizeInventory,
  countGearAndMaterials,
  getInventoryLimits,
  getEquippedGearIds,
  toggleInventoryLock,
  type SaveSnapshot,
} from '@tbm/game-runtime';
import { gearSlotName, materialName, rarityLabel, speciesName } from '../game/format';
import { GearTooltip } from './GearTooltip';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

type Tab = 'gear' | 'material' | 'contract';

export function InventoryPanel({ save, onUpdate, onToast }: Props) {
  const [tab, setTab] = useState<Tab>('gear');
  const [pendingEquipId, setPendingEquipId] = useState<string | null>(null);
  const limits = getInventoryLimits(save);
  const stashCount = countGearAndMaterials(save);
  const equippedIds = getEquippedGearIds(save);
  const locked = new Set(save.inventoryLockedIds ?? []);

  const pendingGear = pendingEquipId
    ? save.inventory.find((i) => i.id === pendingEquipId && i.type === 'gear')
    : null;

  const items = organizeInventory(
    save.inventory.filter((i) => {
      if (tab === 'gear') return i.type === 'gear' && !equippedIds.has(i.id);
      if (tab === 'material') return i.type === 'material';
      return i.type === 'contract';
    })
  );

  if (pendingGear && pendingGear.type === 'gear') {
    return (
      <div className="panel-list">
        <p className="panel-hint">
          Equipar{' '}
          <GearTooltip gear={pendingGear}>
            <span className={`rarity-text-${pendingGear.rarity}`}>
              {rarityLabel(pendingGear.rarity)} — {gearSlotName(pendingGear.slot)} Lv{pendingGear.level}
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
      <p className="panel-hint">
        {tab !== 'contract'
          ? `${stashCount}/${limits.gearMaterialCapacity} itens`
          : `${items.length} contratos`}
      </p>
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
        {items.length === 0 && <p className="panel-hint">Vazio</p>}
        {items.map((item) => (
          <div
            key={item.id}
            className={`panel-row ${locked.has(item.id) ? 'locked' : ''} ${
              item.type !== 'material' ? `rarity-${item.rarity}` : ''
            }`}
          >
            <span>
              {item.type === 'gear' && (
                <GearTooltip gear={item}>
                  <span className={`rarity-text-${item.rarity}`}>
                    {rarityLabel(item.rarity)} — {gearSlotName(item.slot)} Lv{item.level}
                  </span>
                </GearTooltip>
              )}
              {item.type === 'contract' && (
                <span className={`rarity-text-${item.rarity}`}>
                  Contrato {speciesName(item.speciesId)} ({rarityLabel(item.rarity)})
                </span>
              )}
              {item.type === 'material' && `${materialName(item.materialKey)} ×${item.count}`}
              {locked.has(item.id) ? ' 🔒' : ''}
            </span>
            {item.type === 'gear' && (
              <>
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
              </>
            )}
            {item.type === 'contract' && (
              <button
                type="button"
                className="panel-btn small"
                onClick={() => {
                  const r = activateContract(save, item.id);
                  if ('error' in r) {
                    const msgs: Record<string, string> = {
                      contract_not_found: 'Contrato não encontrado',
                      species_locked: 'Espécie não desbloqueada',
                    };
                    onToast?.(msgs[r.error] ?? r.error);
                  } else {
                    onUpdate(r);
                    onToast?.(`Monstro ${speciesName(item.speciesId)} ativado!`);
                  }
                }}
              >
                Ativar
              </button>
            )}
          </div>
        ))}
      </div>
      {tab === 'gear' && (
        <p className="panel-hint">Alt+click em Equip para travar item</p>
      )}
    </div>
  );
}
