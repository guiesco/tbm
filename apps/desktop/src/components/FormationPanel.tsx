import {
  setFormationSlot,
  speciesData,
  unlockSpecies,
  type SaveSnapshot,
  type SpeciesId,
} from '@tbm/game-runtime';
import { formatNumber, speciesName } from '../game/format';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

export function FormationPanel({ save, onUpdate, onToast }: Props) {
  return (
    <div className="panel-list">
      <p className="panel-hint">Slots: {save.formationSlots}/3</p>
      {save.formation.map((slotId, i) => (
        <div key={i} className="panel-row">
          <span>Slot {i + 1}</span>
          <select
            value={slotId ?? ''}
            disabled={i >= save.formationSlots}
            onChange={(e) => {
              const v = e.target.value || null;
              onUpdate(setFormationSlot(save, i, v));
            }}
          >
            <option value="">— vazio —</option>
            {save.monsters.map((m) => (
              <option key={m.instanceId} value={m.instanceId}>
                {speciesName(m.speciesId)} Lv{m.level}
              </option>
            ))}
          </select>
        </div>
      ))}
      <hr />
      <p className="panel-hint">Desbloquear espécies</p>
      <div className="panel-scroll">
        {speciesData.species
          .filter((s) => !save.speciesUnlocked.includes(s.id as SpeciesId))
          .map((s) => (
            <button
              key={s.id}
              type="button"
              className="panel-btn"
              disabled={save.currencies.gold < s.unlockGoldCost}
              onClick={() => {
                const r = unlockSpecies(save, s.id as SpeciesId, s.unlockGoldCost);
                if ('error' in r) onToast?.('Gold insuficiente');
                else {
                  onUpdate(r);
                  onToast?.(`${s.name} desbloqueado!`);
                }
              }}
            >
              {s.name} ({formatNumber(s.unlockGoldCost)}g)
            </button>
          ))}
      </div>
    </div>
  );
}
