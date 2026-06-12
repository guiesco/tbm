import { useState } from 'react';
import { useGameStore } from './game/useGameStore';
import { useUiPreferences } from './game/useUiPreferences';
import { useAlwaysOnTop } from './game/useAlwaysOnTop';
import { onWindowDragPointerDown } from './game/useWindowDrag';
import { closeAppWindow } from './game/windowControls';
import { useCombatLoop } from './game/useCombatLoop';
import { CombatView } from './components/CombatView';
import { PanelOverlay } from './components/PanelOverlay';
import { FormationPanel } from './components/FormationPanel';
import { PortalPanel } from './components/PortalPanel';
import { CovilPanel } from './components/CovilPanel';
import { LabPanel } from './components/LabPanel';
import { InventoryPanel } from './components/InventoryPanel';
import { TradeShipPanel } from './components/TradeShipPanel';
import { MailboxPanel } from './components/MailboxPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { MonstersPanel } from './components/MonstersPanel';

type Panel = 'formation' | 'portal' | 'lab' | 'covil' | 'inventory' | 'monsters' | 'trade' | 'mailbox' | 'settings' | null;

function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m}min`;
}

export default function App() {
  const {
    save,
    loading,
    toast,
    showToast,
    updateSave,
    resetProgress,
    offlineReport,
    clearOfflineReport,
    sync,
  } = useGameStore();
  const [panel, setPanel] = useState<Panel>(null);
  const { uiScale, setUiScale } = useUiPreferences();
  const combatView = useCombatLoop(save, updateSave);
  useAlwaysOnTop();

  if (loading || !save) {
    return (
      <div className="app" onPointerDown={onWindowDragPointerDown}>
        <p className="placeholder">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="app" onPointerDown={onWindowDragPointerDown}>
      <header className="header">
        <button type="button" title="Trade Ship" className="icon-btn" onClick={() => setPanel('trade')}>
          ⛵
        </button>
        <span className="title">Task Bar Monsters</span>
        <div className="header-actions">
          <button type="button" title="Configurações" className="icon-btn" onClick={() => setPanel('settings')}>
            ⚙
          </button>
          <button type="button" title="Mailbox" className="icon-btn" onClick={() => setPanel('mailbox')}>
            ✉
          </button>
          <button
            type="button"
            title="Fechar"
            className="icon-btn window-close"
            onClick={() => void closeAppWindow()}
          >
            ✕
          </button>
        </div>
      </header>

      <CombatView
        save={save}
        view={combatView}
        onSaveUpdate={updateSave}
        onToast={showToast}
      />

      <footer className="footer">
        <button type="button" onClick={() => setPanel('portal')}>
          Portal
        </button>
        <button type="button" onClick={() => setPanel('formation')}>
          Formação
        </button>
        <button type="button" onClick={() => setPanel('lab')}>
          Lab
        </button>
        <button type="button" onClick={() => setPanel('covil')}>
          Covil
        </button>
        <button type="button" onClick={() => setPanel('inventory')}>
          Inv
        </button>
        <button type="button" onClick={() => setPanel('monsters')}>
          Monstros
        </button>
      </footer>

      {toast && <div className="toast">{toast}</div>}

      {offlineReport && (
        <PanelOverlay title="Bem-vindo de volta!" onClose={clearOfflineReport}>
          <div className="offline-report">
            <p>
              Seus monstros caçaram por{' '}
              <strong>{formatDuration(offlineReport.cappedMs)}</strong> enquanto você
              esteve fora{offlineReport.elapsedMs > offlineReport.cappedMs ? ' (cap de 8h)' : ''}.
            </p>
            <ul>
              <li>🗡 {offlineReport.kills.toLocaleString('pt-BR')} inimigos derrotados</li>
              <li>🪙 +{offlineReport.gold.toLocaleString('pt-BR')} gold</li>
              <li>✨ +{offlineReport.xpPerMonster.toLocaleString('pt-BR')} XP por monstro</li>
              {offlineReport.levelUps.map((lu) => (
                <li key={`${lu.speciesId}-${lu.level}`}>
                  ⬆ {lu.speciesId} chegou ao nível {lu.level}!
                </li>
              ))}
            </ul>
            <button type="button" className="panel-btn" onClick={clearOfflineReport}>
              Coletar
            </button>
          </div>
        </PanelOverlay>
      )}

      {panel === 'formation' && (
        <PanelOverlay title="Formação" onClose={() => setPanel(null)}>
          <FormationPanel save={save} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'portal' && (
        <PanelOverlay title="Portal" onClose={() => setPanel(null)}>
          <PortalPanel
            save={save}
            onSelect={(stageId) => {
              updateSave({ ...save, activeStageId: stageId });
              showToast(`Stage ${stageId}`);
              setPanel(null);
            }}
            onUpdate={updateSave}
            onToast={showToast}
          />
        </PanelOverlay>
      )}
      {panel === 'covil' && (
        <PanelOverlay title="Árvore do Covil" onClose={() => setPanel(null)}>
          <CovilPanel save={save} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'lab' && (
        <PanelOverlay title="Ninho Lab" onClose={() => setPanel(null)}>
          <LabPanel save={save} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'inventory' && (
        <PanelOverlay title="Inventário" onClose={() => setPanel(null)}>
          <InventoryPanel save={save} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'monsters' && (
        <PanelOverlay title="Monstros" onClose={() => setPanel(null)}>
          <MonstersPanel save={save} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'trade' && (
        <PanelOverlay title="Trade Ship" onClose={() => setPanel(null)}>
          <TradeShipPanel save={save} sync={sync} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'mailbox' && (
        <PanelOverlay title="Mailbox" onClose={() => setPanel(null)}>
          <MailboxPanel save={save} sync={sync} onUpdate={updateSave} onToast={showToast} />
        </PanelOverlay>
      )}
      {panel === 'settings' && (
        <PanelOverlay title="Configurações" onClose={() => setPanel(null)}>
          <SettingsPanel
            save={save}
            uiScale={uiScale}
            onUiScaleChange={setUiScale}
            onReset={async () => {
              const ok = await resetProgress();
              if (ok) setPanel(null);
              return ok;
            }}
          />
        </PanelOverlay>
      )}
    </div>
  );
}
