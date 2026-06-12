import { useEffect, useRef, useState } from 'react';
import type { CombatSessionView, SaveSnapshot } from '@tbm/game-runtime';
import { CombatArena } from './CombatArena';
import { ChestBar } from './ChestBar';
import { CombatLogPanel } from './CombatLogPanel';
import { formatNumber } from '../game/format';

interface Props {
  save: SaveSnapshot;
  view: CombatSessionView | null;
  onSaveUpdate?: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

const PHASE_LABELS: Record<string, string> = {
  idle: 'Aguardando',
  fighting: 'Em combate',
  wave_clear: 'Onda limpa',
  stage_clear: 'Stage limpo',
  defeat: 'Derrota',
};

interface Banner {
  id: number;
  text: string;
  kind: 'clear' | 'defeat';
}

/** Mostra um banner animado quando o lastEvent indica wave/stage clear ou derrota. */
function useCombatBanner(lastEvent?: string): Banner | null {
  const [banner, setBanner] = useState<Banner | null>(null);
  const seq = useRef(0);
  const prevEvent = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!lastEvent || lastEvent === prevEvent.current) return;
    prevEvent.current = lastEvent;

    const isDefeat = lastEvent.startsWith('Derrota');
    const isClear =
      lastEvent.includes('limp') || lastEvent.startsWith('Avançando');
    if (!isDefeat && !isClear) return;

    const id = ++seq.current;
    setBanner({ id, text: lastEvent, kind: isDefeat ? 'defeat' : 'clear' });
    const timer = setTimeout(() => {
      setBanner((b) => (b?.id === id ? null : b));
    }, 1400);
    return () => clearTimeout(timer);
  }, [lastEvent]);

  return banner;
}

export function CombatView({ save, view, onSaveUpdate, onToast }: Props) {
  const banner = useCombatBanner(view?.lastEvent);
  const [showLog, setShowLog] = useState(false);
  const wavePct = view && view.waveTotal > 0 ? (view.waveIndex / view.waveTotal) * 100 : 0;
  const teamHpPct = Math.round((view?.playerHpPct ?? 1) * 100);

  return (
    <div className="combat-view">
      <div className="combat-stats">
        <span>🪙 {formatNumber(save.currencies.gold)}</span>
        <span>+{formatNumber(save.sessionGold)} sessão</span>
        <button
          type="button"
          className={`combat-log-btn ${showLog ? 'active' : ''}`}
          title="Log de combate e drops"
          onClick={() => setShowLog((v) => !v)}
        >
          📊 Log
        </button>
      </div>
      {onSaveUpdate && (
        <ChestBar save={save} onUpdate={onSaveUpdate} onToast={onToast} />
      )}
      <div style={{ position: 'relative', flex: 1, display: 'flex', minHeight: 0 }}>
        <CombatArena view={view} />
        {banner && (
          <div
            key={banner.id}
            className={`combat-banner ${banner.kind === 'defeat' ? 'defeat' : ''}`}
          >
            {banner.text}
          </div>
        )}
      </div>
      <div className="progress-row" title="HP do time">
        <span>❤</span>
        <div className="progress-track">
          <div className="progress-fill hp" style={{ width: `${teamHpPct}%` }} />
        </div>
        <span>{teamHpPct}%</span>
      </div>
      <div className="progress-row" title="Progresso de ondas">
        <span>🌊</span>
        <div className="progress-track">
          <div className="progress-fill wave" style={{ width: `${wavePct}%` }} />
        </div>
        <span>
          {view ? Math.min(view.waveIndex + 1, view.waveTotal) : 1}/{view?.waveTotal ?? '?'}
        </span>
      </div>
      <p className="stage-label">
        {view?.stageId ?? save.activeStageId} · {view?.enemiesAlive ?? 0} inimigos ·{' '}
        {PHASE_LABELS[view?.phase ?? 'idle'] ?? view?.phase}
      </p>
      {onSaveUpdate && (
        <div className="idle-toggle" role="group" aria-label="Modo idle">
          <button
            type="button"
            className={save.idleMode === 'advance' ? 'active' : ''}
            onClick={() => onSaveUpdate({ ...save, idleMode: 'advance' })}
          >
            Avançar
          </button>
          <button
            type="button"
            className={save.idleMode === 'repeat' ? 'active' : ''}
            onClick={() => onSaveUpdate({ ...save, idleMode: 'repeat' })}
          >
            Repetir
          </button>
        </div>
      )}
      {view?.lastEvent && <p className="event-label">{view.lastEvent}</p>}
      {showLog && <CombatLogPanel view={view} onClose={() => setShowLog(false)} />}
    </div>
  );
}
