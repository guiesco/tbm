import { useState } from 'react';
import {
  canAscend,
  listUnlockedStages,
  performAscension,
  type SaveSnapshot,
} from '@tbm/game-runtime';

interface Props {
  save: SaveSnapshot;
  onSelect: (stageId: string) => void;
  onUpdate?: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

export function PortalPanel({ save, onSelect, onUpdate, onToast }: Props) {
  const stages = listUnlockedStages(save);
  const [confirmAscension, setConfirmAscension] = useState(false);

  return (
    <div className="panel-list panel-scroll">
      {(save.ascensionCount ?? 0) > 0 && (
        <p className="panel-hint ascension-badge">
          ☄ {save.ascensionCount} Marca{save.ascensionCount > 1 ? 's' : ''} de Ascensão
          (+{Math.round(save.ascensionCount * 10)}% stats e recompensas)
        </p>
      )}
      {canAscend(save) && onUpdate && (
        <button
          type="button"
          className={`panel-btn ascension ${confirmAscension ? 'danger' : ''}`}
          onClick={() => {
            if (!confirmAscension) {
              setConfirmAscension(true);
              onToast?.('Ascensão reseta stages e níveis. Clique de novo para confirmar.');
              return;
            }
            const r = performAscension(save);
            if ('error' in r) {
              onToast?.('Ascensão bloqueada');
            } else {
              onUpdate(r);
              onToast?.('☄ Ascensão! +1 Marca permanente');
            }
            setConfirmAscension(false);
          }}
        >
          ☄ {confirmAscension ? 'Confirmar Ascensão?' : 'Ascender (mantém Covil/Lab/itens)'}
        </button>
      )}
      {stages.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`panel-btn ${save.activeStageId === s.id ? 'active' : ''}`}
          onClick={() => onSelect(s.id)}
        >
          {s.displayName}
          {save.clearedStages.includes(s.id) ? ' ✓' : ''}
        </button>
      ))}
    </div>
  );
}
