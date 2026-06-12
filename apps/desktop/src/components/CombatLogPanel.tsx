import { useState } from 'react';
import type { CombatSessionView } from '@tbm/game-runtime';
import { formatNumber } from '../game/format';

interface Props {
  view: CombatSessionView | null;
  onClose: () => void;
}

type CombatTab = 'combat' | 'drops';
type CombatMode = 'table' | 'chart';

function formatChestId(chestId: string): string {
  return chestId
    .replace(/^chest_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function CombatStatsTable({ view }: { view: CombatSessionView }) {
  const allies = view.combatStats.filter((s) => s.team === 'player');
  const enemies = view.combatStats.filter((s) => s.team === 'enemy');

  const renderRows = (rows: typeof view.combatStats, team: 'player' | 'enemy') => {
    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={4} className="combat-log-empty">
            Nenhum dado ainda
          </td>
        </tr>
      );
    }
    return rows.map((row) => (
      <tr key={row.unitId} className={team === 'player' ? 'ally' : 'enemy'}>
        <td>
          <span className={`combat-log-dot ${row.alive ? 'alive' : 'dead'}`} />
          {row.label}
        </td>
        <td className="num damage">{formatNumber(row.damageDealt)}</td>
        <td className="num heal">{formatNumber(row.healingDone)}</td>
        <td className="num defend">{formatNumber(row.damageDefended)}</td>
      </tr>
    ));
  };

  return (
    <div className="combat-log-table-wrap">
      <table className="combat-log-table">
        <thead>
          <tr>
            <th>Unidade</th>
            <th>Dano</th>
            <th>Cura</th>
            <th>Defesa</th>
          </tr>
        </thead>
        <tbody>
          {allies.length > 0 && (
            <>
              <tr className="combat-log-section">
                <td colSpan={4}>Aliados</td>
              </tr>
              {renderRows(allies, 'player')}
            </>
          )}
          {enemies.length > 0 && (
            <>
              <tr className="combat-log-section">
                <td colSpan={4}>Inimigos</td>
              </tr>
              {renderRows(enemies, 'enemy')}
            </>
          )}
          {allies.length === 0 && enemies.length === 0 && renderRows([], 'player')}
        </tbody>
      </table>
    </div>
  );
}

function StatBar({
  label,
  value,
  max,
  kind,
}: {
  label: string;
  value: number;
  max: number;
  kind: 'damage' | 'heal' | 'defend';
}) {
  if (value <= 0) return null;
  return (
    <div className={`combat-log-mini-bar ${kind}`}>
      <span className="combat-log-mini-label">{label}</span>
      <div className="combat-log-bar-track">
        <div
          className={`combat-log-bar-fill ${kind}`}
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
      <span className="combat-log-mini-value">{formatNumber(value)}</span>
    </div>
  );
}

function CombatStatsChart({ view }: { view: CombatSessionView }) {
  const rows = [...view.combatStats].sort((a, b) => b.damageDealt - a.damageDealt);
  const max = Math.max(
    1,
    ...rows.flatMap((r) => [r.damageDealt, r.healingDone, r.damageDefended])
  );

  if (rows.length === 0) {
    return <p className="combat-log-empty">Nenhum dano registrado ainda.</p>;
  }

  return (
    <div className="combat-log-chart">
      {rows.map((row) => (
        <div key={row.unitId} className={`combat-log-unit-chart ${row.team}`}>
          <div className="combat-log-unit-title">
            <span className={`combat-log-dot ${row.alive ? 'alive' : 'dead'}`} />
            {row.label}
          </div>
          <StatBar label="Dano" value={row.damageDealt} max={max} kind="damage" />
          <StatBar label="Cura" value={row.healingDone} max={max} kind="heal" />
          <StatBar label="Defesa" value={row.damageDefended} max={max} kind="defend" />
        </div>
      ))}
    </div>
  );
}

function DropLogList({ view }: { view: CombatSessionView }) {
  const { dropTotals, dropLog } = view;
  const formationXpNote =
    dropLog.length > 0 ? ` (${formatNumber(dropLog[dropLog.length - 1].xpPerMonster)}/mono)` : '';

  return (
    <div className="combat-drop-log">
      <div className="combat-drop-totals">
        <span>🗡 {formatNumber(dropTotals.kills)} kills</span>
        <span>🪙 +{formatNumber(dropTotals.gold)}</span>
        <span>✨ +{formatNumber(dropTotals.xp)} XP{formationXpNote}</span>
        <span>📦 {dropTotals.chests}</span>
      </div>
      <div className="combat-drop-entries">
        {dropLog.length === 0 ? (
          <p className="combat-log-empty">Nenhum drop nesta sessão.</p>
        ) : (
          [...dropLog].reverse().map((entry) => {
            const parts: string[] = [];
            if (entry.gold > 0) parts.push(`+${formatNumber(entry.gold)} ouro`);
            if (entry.xpPerMonster > 0) {
              parts.push(`+${formatNumber(entry.xpPerMonster)} XP/mono`);
            }
            if (entry.chestId) parts.push(`📦 ${formatChestId(entry.chestId)}`);
            const loot = parts.length > 0 ? parts.join(' · ') : 'sem loot';
            return (
              <p key={entry.id} className="combat-drop-line">
                <span className="combat-drop-enemy">{entry.enemyLabel}</span>
                <span className="combat-drop-loot">{loot}</span>
              </p>
            );
          })
        )}
      </div>
    </div>
  );
}

export function CombatLogPanel({ view, onClose }: Props) {
  const [tab, setTab] = useState<CombatTab>('combat');
  const [mode, setMode] = useState<CombatMode>('table');

  return (
    <div className="combat-log-overlay">
      <div className="combat-log-header">
        <span>Log de batalha</span>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Fechar">
          ✕
        </button>
      </div>
      <div className="combat-log-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          className={tab === 'combat' ? 'active' : ''}
          onClick={() => setTab('combat')}
        >
          Combate
        </button>
        <button
          type="button"
          role="tab"
          className={tab === 'drops' ? 'active' : ''}
          onClick={() => setTab('drops')}
        >
          Drops
        </button>
      </div>
      {tab === 'combat' && (
        <div className="combat-log-mode-toggle" role="group" aria-label="Visualização">
          <button
            type="button"
            className={mode === 'table' ? 'active' : ''}
            onClick={() => setMode('table')}
          >
            Tabela
          </button>
          <button
            type="button"
            className={mode === 'chart' ? 'active' : ''}
            onClick={() => setMode('chart')}
          >
            Gráfico
          </button>
        </div>
      )}
      <div className="combat-log-body">
        {!view ? (
          <p className="combat-log-empty">Aguardando combate...</p>
        ) : tab === 'drops' ? (
          <DropLogList view={view} />
        ) : mode === 'chart' ? (
          <CombatStatsChart view={view} />
        ) : (
          <CombatStatsTable view={view} />
        )}
      </div>
    </div>
  );
}
