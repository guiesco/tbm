import { useState } from 'react';
import { getSkillDef } from '@tbm/combat-engine';
import {
  equipGear,
  unequipGear,
  xpToLevel,
  getMonsterCombatPreview,
  getUnequippedGear,
  canMonsterEquipGear,
  getGearSlot,
  upgradeMonsterSkill,
  toggleMonsterActiveSkill,
  getSkillUpgradeBudget,
  getAvailableUpgradeOptions,
  getActiveSkillSlotCount,
  normalizeMonster,
  MAX_STARS,
  speciesData,
  type SaveSnapshot,
  type MonsterInstance,
  type SkillUpgradePick,
} from '@tbm/game-runtime';
import {
  formatNumber,
  formatStars,
  gearTypeName,
  rarityLabel,
  skillName,
  skillUpgradePickFromOption,
  speciesName,
} from '../game/format';
import { GearTooltip } from './GearTooltip';
import { SkillTooltip } from './SkillTooltip';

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
  const [upgradeSkillId, setUpgradeSkillId] = useState<string | null>(null);

  const monster = save.monsters.find((m) => m.instanceId === selectedId);
  const preview = monster ? getMonsterCombatPreview(save, monster.instanceId) : null;
  const inFormation = monster ? save.formation.includes(monster.instanceId) : false;

  if (save.monsters.length === 0) {
    return <div className="panel-list"><p className="panel-hint">Nenhum monstro</p></div>;
  }

  const availableGear = equipSlot && monster
    ? getUnequippedGear(save).filter(
        (i) => getGearSlot(i) === equipSlot && canMonsterEquipGear(monster.speciesId, i)
      )
    : [];

  return (
    <div className="panel-list">
      <div className="tab-row">
        {save.monsters.map((m) => {
          const norm = normalizeMonster(m);
          return (
            <button
              key={m.instanceId}
              type="button"
              className={selectedId === m.instanceId ? 'active' : ''}
              onClick={() => {
                setSelectedId(m.instanceId);
                setEquipSlot(null);
                setUpgradeSkillId(null);
              }}
            >
              {speciesName(m.speciesId)} Lv{m.level}
              {norm.stars > 0 ? ` ${formatStars(norm.stars)}` : ''}
            </button>
          );
        })}
      </div>

      {monster && preview && !equipSlot && (
        <MonsterDetail
          monster={monster}
          preview={preview}
          inFormation={inFormation}
          save={save}
          upgradeSkillId={upgradeSkillId}
          onEquipSlot={setEquipSlot}
          onUpgradeSkillId={setUpgradeSkillId}
          onUpdate={onUpdate}
          onToast={onToast}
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
                    {rarityLabel(item.rarity)} {gearTypeName(item.gearType)} Nv{item.itemLevel}
                  </span>
                </GearTooltip>
                <button
                  type="button"
                  className="panel-btn small"
                  onClick={() => {
                    const r = equipGear(save, monster.instanceId, item.id);
                    if ('error' in r) {
                      onToast(
                        r.error === 'species_incompatible'
                          ? 'Este monstro não pode usar este equipamento'
                          : r.error
                      );
                    }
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

function skillKindLabel(skillId: string): 'Passiva' | 'Ativa' | 'Base' {
  const def = getSkillDef(skillId);
  if (!def) return 'Base';
  if (def.cooldownSec > 0) return 'Ativa';
  if (def.auraMods?.length || (def.damageMultiplier <= 0 && !def.healMultiplier)) {
    return 'Passiva';
  }
  return 'Base';
}

function MonsterDetail({
  monster, preview, inFormation, save, upgradeSkillId,
  onEquipSlot, onUpgradeSkillId, onUpdate, onToast, onUnequip,
}: {
  monster: MonsterInstance;
  preview: { hp: number; atk: number; armor: number; skills: string[] };
  inFormation: boolean;
  save: SaveSnapshot;
  upgradeSkillId: string | null;
  onEquipSlot: (s: GearSlot) => void;
  onUpgradeSkillId: (id: string | null) => void;
  onUpdate: (s: SaveSnapshot) => void;
  onToast: (msg: string) => void;
  onUnequip: (s: GearSlot) => void;
}) {
  const m = normalizeMonster(monster);
  const xpNeeded = xpToLevel(monster.level);
  const xpPct = xpNeeded > 0 ? Math.min(100, (monster.xp / xpNeeded) * 100) : 100;
  const rarity = monster.rarity ?? 'common';
  const budget = getSkillUpgradeBudget(m);
  const activeSlots = getActiveSkillSlotCount(save);
  const speciesSkills = speciesData.species.find((s) => s.id === m.speciesId)?.skills ?? [];
  const unlockedSkills = speciesSkills.filter((s) => s.unlockLevel <= m.level);

  const applyUpgrade = (skillId: string, pick: SkillUpgradePick) => {
    const r = upgradeMonsterSkill(save, m.instanceId, skillId, pick);
    if ('error' in r) {
      const msgs: Record<string, string> = {
        no_upgrade_points: 'Sem pontos de ascensão',
        skill_max_level: 'Skill no nível máximo',
        invalid_upgrade_pick: 'Upgrade inválido',
        skill_locked: 'Skill bloqueada',
      };
      onToast(msgs[r.error] ?? r.error);
      return;
    }
    onUpdate(r);
    onToast(`${skillName(skillId)} melhorada!`);
    onUpgradeSkillId(null);
  };

  const toggleActive = (skillId: string) => {
    const r = toggleMonsterActiveSkill(save, m.instanceId, skillId);
    if ('error' in r) {
      const msgs: Record<string, string> = {
        active_slots_full: `Máx. ${activeSlots} skills ativas`,
        not_active_skill: 'Não é skill ativa',
        skill_locked: 'Skill bloqueada',
      };
      onToast(msgs[r.error] ?? r.error);
      return;
    }
    onUpdate(r);
  };

  return (
    <div className="scroll">
      <p className="panel-hint">
        <span className={`rarity-text-${rarity}`}>
          {speciesName(monster.speciesId)} — {rarityLabel(rarity)}
        </span>{' '}
        {inFormation ? '(Formação)' : ''}
      </p>
      <p className="panel-hint star-rating" title="Ascensão via contratos">
        {formatStars(m.stars, MAX_STARS)}
        {budget > 0 && <span className="skill-budget"> · {budget} pt{budget !== 1 ? 's' : ''} disponível</span>}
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

      <p className="panel-hint" style={{ marginTop: 8 }}>
        Skills ({activeSlots} ativas):
      </p>
      <div className="skill-grid">
        {unlockedSkills.map((sk) => {
          const kind = skillKindLabel(sk.id);
          const def = getSkillDef(sk.id);
          const isActiveKind = kind === 'Ativa';
          const isSelected = m.activeSkills.includes(sk.id);
          const upgradeState = m.skillUpgrades[sk.id];
          const level = upgradeState?.level ?? 0;
          const showPicker = upgradeSkillId === sk.id;

          return (
            <div
              key={sk.id}
              className={`skill-card ${kind.toLowerCase()}${isSelected ? ' active-slot' : ''}`}
            >
              <div className="skill-card-header">
                <SkillTooltip skillId={sk.id} upgradeState={upgradeState}>
                  <span className="skill-card-name">{skillName(sk.id)}</span>
                </SkillTooltip>
                <span className={`skill-badge skill-badge-${kind.toLowerCase()}`}>{kind}</span>
              </div>
              {level > 0 && <span className="skill-level">nv. {level}/5</span>}
              {isActiveKind && (
                <button
                  type="button"
                  className={`panel-btn small skill-slot-btn${isSelected ? ' active' : ''}`}
                  onClick={() => toggleActive(sk.id)}
                  title={isSelected ? 'Remover do loadout' : 'Adicionar ao loadout'}
                >
                  {isSelected ? '● Ativa' : '○ Inativa'}
                </button>
              )}
              {budget > 0 && level < 5 && def && (
                <button
                  type="button"
                  className="panel-btn small skill-upgrade-btn"
                  onClick={() => onUpgradeSkillId(showPicker ? null : sk.id)}
                >
                  +
                </button>
              )}
              {showPicker && (
                <div className="skill-upgrade-picker">
                  {getAvailableUpgradeOptions(sk.id, upgradeState).map((opt) => (
                    <button
                      key={`${opt.kind}-${opt.stat ?? ''}`}
                      type="button"
                      className="panel-btn small"
                      onClick={() =>
                        applyUpgrade(sk.id, skillUpgradePickFromOption(opt.kind, opt.stat))
                      }
                    >
                      {opt.label}: {opt.preview}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="panel-btn small"
                    onClick={() => onUpgradeSkillId(null)}
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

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
                    {gearTypeName(gear.gearType)} Nv{gear.itemLevel}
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
