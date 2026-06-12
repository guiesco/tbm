import {
  removeContractFromInventory,
  getExportTax,
  payExportTax,
  validateContractExport,
  type SaveSnapshot,
} from '@tbm/game-runtime';
import type { SyncClient } from '@tbm/game-runtime';
import { formatNumber, rarityLabel, speciesName } from '../game/format';

interface Props {
  save: SaveSnapshot;
  sync: React.MutableRefObject<SyncClient | null>;
  onUpdate: (s: SaveSnapshot) => void;
  onToast: (msg: string) => void;
}

export function TradeShipPanel({ save, sync, onUpdate, onToast }: Props) {
  const contracts = save.inventory.filter((i) => i.type === 'contract');

  return (
    <div className="panel-list scroll">
      <p className="panel-hint">Exportar genes (simulado, sem Steam)</p>
      {contracts.length === 0 && <p className="panel-hint">Nenhum contrato no inventário</p>}
      {contracts.map((c) => {
        if (c.type !== 'contract') return null;
        return (
          <button
            key={c.id}
            type="button"
            className={`panel-btn rarity-${c.rarity}`}
            onClick={async () => {
              const valid = validateContractExport(c);
              if ('error' in valid) {
                onToast(
                  valid.error === 'seal_required'
                    ? 'Contratos Arcana+ precisam de selo (Lab)'
                    : 'Apenas contratos Immortal+ podem ser exportados'
                );
                return;
              }
              const tax = getExportTax(c.rarity);
              const taxResult = payExportTax(save, c.rarity);
              if ('error' in taxResult) {
                onToast(`Gold insuficiente (precisa ${tax})`);
                return;
              }
              try {
                await sync.current?.exportContract({
                  geneSeed: c.geneSeed,
                  speciesId: c.speciesId,
                  rarity: c.rarity,
                });
                let next = taxResult;
                next = removeContractFromInventory(next, c.id);
                onUpdate(next);
                onToast(`Exportado! Taxa: ${formatNumber(tax)} gold. Verifique a Mailbox.`);
              } catch (e) {
                onToast(String(e));
              }
            }}
          >
            Exportar {speciesName(c.speciesId)} ({rarityLabel(c.rarity)}) — {formatNumber(getExportTax(c.rarity))}g
          </button>
        );
      })}
    </div>
  );
}
