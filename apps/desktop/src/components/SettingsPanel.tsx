import { useState } from 'react';
import type { SaveSnapshot } from '@tbm/game-runtime';
import {
  UI_SCALE_OPTIONS,
  formatUiScaleLabel,
  type UiScale,
} from '../game/uiPreferences';

interface Props {
  save: SaveSnapshot;
  uiScale: UiScale;
  onUiScaleChange: (scale: UiScale) => void;
  onReset: () => Promise<boolean>;
}

export function SettingsPanel({ save, uiScale, onUiScaleChange, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    try {
      await onReset();
      setConfirming(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="panel-list">
      <div className="settings-section">
        <p className="settings-label">Conta</p>
        <p className="panel-hint">ID: {save.steamId}</p>
        <p className="panel-hint">
          Stages: {save.clearedStages.length} · Ouro: {save.currencies.gold}
        </p>
      </div>

      <div className="settings-section">
        <p className="settings-label">Interface</p>
        <p className="panel-hint">A janela redimensiona automaticamente.</p>
        <div className="idle-toggle" role="group" aria-label="Tamanho da interface">
          {UI_SCALE_OPTIONS.map((scale) => (
            <button
              key={scale}
              type="button"
              className={uiScale === scale ? 'active' : ''}
              onClick={() => onUiScaleChange(scale)}
            >
              {formatUiScaleLabel(scale)}
            </button>
          ))}
        </div>
      </div>

      <div className="settings-section">
        <p className="settings-label">Progresso</p>
        {!confirming ? (
          <button
            type="button"
            className="panel-btn danger"
            onClick={() => setConfirming(true)}
          >
            Resetar progresso
          </button>
        ) : (
          <div className="settings-confirm">
            <p className="panel-hint">
              Apaga monstros, inventário, Covil, stages e ouro. Esta ação não pode ser desfeita.
            </p>
            <div className="settings-confirm-actions">
              <button
                type="button"
                className="panel-btn danger"
                disabled={resetting}
                onClick={handleReset}
              >
                {resetting ? 'Resetando…' : 'Confirmar reset'}
              </button>
              <button
                type="button"
                className="panel-btn"
                disabled={resetting}
                onClick={() => setConfirming(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
