import { openChest, getInventoryLimits, type SaveSnapshot } from '@tbm/game-runtime';
import { formatLootToast } from '../game/format';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

export function ChestBar({ save, onUpdate, onToast }: Props) {
  const limits = getInventoryLimits(save);
  const slots = save.chestSlots ?? [];
  const filled = slots.filter(Boolean).length;
  const isFull = filled > 0 && filled >= limits.chestSlotCount;

  return (
    <div className={`chest-bar ${isFull ? 'full' : ''}`}>
      <span className="chest-bar-label">
        Baús {filled}/{limits.chestSlotCount}
      </span>
      <div className="chest-bar-slots">
        {slots.map((chest, i) => (
          <button
            key={chest?.id ?? `empty-${i}`}
            type="button"
            className={`chest-slot ${chest ? 'filled' : 'empty'}`}
            disabled={!chest}
            title={chest ? chest.chestId : 'Slot vazio'}
            onClick={async () => {
              if (!chest) return;
              const r = await openChest(save, chest.id);
              if ('error' in r) {
                const msg =
                  r.error === 'inventory_full'
                    ? 'Inventário cheio!'
                    : r.error === 'no_chest'
                      ? 'Baú não encontrado'
                      : r.error;
                onToast?.(msg);
                if (r.message) onToast?.(r.message);
                return;
              }
              onUpdate(r.save);
              onToast?.(formatLootToast(r.gold, r.item));
            }}
          >
            {chest ? '📦' : '▫'}
          </button>
        ))}
      </div>
    </div>
  );
}
