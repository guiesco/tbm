import { useEffect, useState } from 'react';
import {
  applyContractAscension,
  getContractActivationPreview,
  findMonsterBySpecies,
  normalizeMonster,
  type SaveSnapshot,
} from '@tbm/game-runtime';
import type { SyncClient } from '@tbm/game-runtime';
import { formatStars, speciesName } from '../game/format';

interface MailboxItem {
  steamItemId: string;
  gamePayload?: { speciesId: string; geneSeed: string; rarity: string };
}

interface Props {
  save: SaveSnapshot;
  sync: React.MutableRefObject<SyncClient | null>;
  onUpdate: (s: SaveSnapshot) => void;
  onToast: (msg: string) => void;
}

export function MailboxPanel({ save, sync, onUpdate, onToast }: Props) {
  const [items, setItems] = useState<MailboxItem[]>([]);

  const refresh = async () => {
    const list = await sync.current?.getMailbox();
    setItems(list ?? []);
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="panel-list scroll">
      <button type="button" className="panel-btn small" onClick={() => refresh()}>
        Atualizar
      </button>
      {items.length === 0 && <p className="panel-hint">Mailbox vazia</p>}
      {items.map((item) => (
        <button
          key={item.steamItemId}
          type="button"
          className="panel-btn"
          onClick={async () => {
            try {
              const res = await sync.current?.claimMailbox(item.steamItemId);
              const payload = res?.item?.gamePayload ?? item.gamePayload;
              if (payload?.speciesId && payload.geneSeed) {
                const speciesId = payload.speciesId as SaveSnapshot['monsters'][0]['speciesId'];
                const preview = getContractActivationPreview(save, speciesId);
                if (preview === 'max_stars') {
                  onToast(`${speciesName(speciesId)} já está em 5★`);
                  refresh();
                  return;
                }
                const ascended = applyContractAscension(save, {
                  speciesId,
                  geneSeed: payload.geneSeed,
                  rarity: payload.rarity ?? 'immortal',
                });
                if ('error' in ascended) {
                  onToast(ascended.error === 'max_stars' ? 'Ascensão máxima (5★)' : ascended.error);
                } else {
                  onUpdate(ascended);
                  if (preview === 'create') {
                    onToast(`${speciesName(speciesId)} desbloqueado (0★)!`);
                  } else {
                    const m = findMonsterBySpecies(ascended, speciesId);
                    const stars = m ? normalizeMonster(m).stars : 0;
                    onToast(`${speciesName(speciesId)} ascendeu para ${formatStars(stars)}!`);
                  }
                }
              } else {
                onToast('Claim falhou: payload incompleto');
              }
              refresh();
            } catch {
              onToast('Falha no claim');
            }
          }}
        >
          Claim {item.gamePayload?.speciesId ? speciesName(item.gamePayload.speciesId) : item.steamItemId}
        </button>
      ))}
    </div>
  );
}
