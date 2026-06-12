import { useState } from 'react';
import {
  equipGear,
  unequipGear,
  xpToLevel,
  getMonsterCombatPreview,
  getUnequippedGear,
  type SaveSnapshot,
  type MonsterInstance,
} from '@tbm/game-runtime';
import { formatNumber, rarityLabel, speciesName } from '../game/format';
import { GearTooltip } from './GearTooltip';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast: (msg: string) => void;
}

type GearSlot = 'weapon' | 'armor' | 'accessory';
const GEAR_SLOTS: GearSlot[] = ['weapon', 'armor', 'accessory'];
const SLOT_LABELS: Record<GearSlot, string> = { weapon: 'Arma', armor: 'Armadura', accessory: 'Acessório' };

export function MonstersPanel({ save, onUpdate, onToast }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(
    save.monsters[0]?.instanceId ?? null
  );
  const [equipSlot, setEquipSlot] = useState<GearSlot | null>(null);

  const monster = save.monsters.find((m) => m.instanceId === selectedId);
  const preview = monster ? getMonsterCombatPreview(save, monster.instanceId) : null;
  const inFormation = monster ? save.formation.includes(monster.instanceId) : false;

  if (save.monsters.length === 0) {
    return <div className="panel-list"><p className="panel-hint">Nenhum monstro</p></div>;
  }

  const availableGear = equipSlot
    ? getUnequippedGear(save).filter((i) => i.slot === equipSlot)
    : [];

  return (
    <div className="panel-list">
      <div className="tab-row">
        {save.monsters.map((m) => (
          <button
            key={m.instanceId}
            type="button"
            className={selectedId === m.instanceId ? 'active' : ''}
            onClick={() => { setSelectedId(m.instanceId); setEquipSlot(null); }}
          >
            {speciesName(m.speciesId)} Lv{m.level}
          </button>
        ))}
      </div>

      {monster && preview && !equipSlot && (
        <MonsterDetail
          monster={monster}
          preview={preview}
          inFormation={inFormation}
          save={save}
          onEquipSlot={setEquipSlot}
          onUnequip={(slot) => {
            const r = unequipGear(save, monster.instanceId, slot);
            if ('error' in r) {
              onToast(r.error === 'inventory_full' ? 'Inventário cheio' : r.error);
              return;
            }
            onUpdate(r);
            onToast(`${SLOT_LABELS[slot]} desequipado`);
          }}
        />
      )}

      {monster && equipSlot && (
        <div className="scroll">
          <p className="panel-hint">Escolher {SLOT_LABELS[equipSlot]}:</p>
          <button type="button" className="panel-btn small" onClick={() => setEquipSlot(null)}>
            Voltar
          </button>
          {availableGear.length === 0 && <p className="panel-hint">Sem gear disponível</p>}
          {availableGear.map((item) => (
            item.type === 'gear' && (
              <div key={item.id} className={`panel-row rarity-${item.rarity}`}>
                <GearTooltip gear={item}>
                  <span className={`rarity-text-${item.rarity}`}>
                    {rarityLabel(item.rarity)} {SLOT_LABELS[item.slot as GearSlot] ?? item.slot} Lv{item.level}
                  </span>
                </GearTooltip>
                <button
                  type="button"
                  className="panel-btn small"
                  onClick={() => {
                    const r = equipGear(save, monster.instanceId, item.id);
                    if ('error' in r) onToast(r.error);
                    else { onUpdate(r); onToast('Equipado!'); }
                    setEquipSlot(null);
                  }}
                >
                  Equipar
                </button>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
}

function MonsterDetail({
  monster, preview, inFormation, save, onEquipSlot, onUnequip,
}: {
  monster: MonsterInstance;
  preview: { hp: number; atk: number; armor: number; skills: string[] };
  inFormation: boolean;
  save: SaveSnapshot;
  onEquipSlot: (s: GearSlot) => void;
  onUnequip: (s: GearSlot) => void;
}) {
  const xpNeeded = xpToLevel(monster.level);
  const xpPct = xpNeeded > 0 ? Math.min(100, (monster.xp / xpNeeded) * 100) : 100;
  const rarity = monster.rarity ?? 'common';
  return (
    <div className="scroll">
      <p className="panel-hint">
        <span className={`rarity-text-${rarity}`}>
          {speciesName(monster.speciesId)} — {rarityLabel(rarity)}
        </span>{' '}
        {inFormation ? '(Formação)' : ''}
      </p>
      <div className="progress-row" title="XP até o próximo nível">
        <span>Lv{monster.level}</span>
        <div className="progress-track">
          <div className="progress-fill xp" style={{ width: `${xpPct}%` }} />
        </div>
        <span>
          {formatNumber(monster.xp)}/{formatNumber(xpNeeded)}
        </span>
      </div>
      <p className="panel-hint">
        HP {formatNumber(preview.hp)} | ATK {formatNumber(preview.atk)} | Armor {formatNumber(preview.armor)}
      </p>
      {preview.skills.length > 0 && (
        <p className="panel-hint">Skills: {preview.skills.join(', ')}</p>
      )}

      <p className="panel-hint" style={{ marginTop: 8 }}>Equipamento:</p>
      {GEAR_SLOTS.map((slot) => {
        const gearId = monster.gear[slot];
        const gear = gearId
          ? save.inventory.find((i) => i.id === gearId && i.type === 'gear')
          : null;
        return (
          <div key={slot} className="panel-row">
            <span>
              {SLOT_LABELS[slot]}:{' '}
              {gear && gear.type === 'gear' ? (
                <GearTooltip gear={gear}>
                  <span className={`rarity-text-${gear.rarity}`}>
                    {rarityLabel(gear.rarity)} Lv{gear.level}
                  </span>
                </GearTooltip>
              ) : (
                '—'
              )}
            </span>
            <span>
              {gear && (
                <button type="button" className="panel-btn small" onClick={() => onUnequip(slot)}>
                  Desequipar
                </button>
              )}
              <button type="button" className="panel-btn small" onClick={() => onEquipSlot(slot)}>
                {gear ? 'Trocar' : 'Equipar'}
              </button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
