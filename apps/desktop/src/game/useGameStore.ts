import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SyncClient,
  applyOfflineProgress,
  createDefaultSave,
  type OfflineReport,
  type SaveSnapshot,
} from '@tbm/game-runtime';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3888';

export function useGameStore() {
  const [save, setSave] = useState<SaveSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const syncRef = useRef<SyncClient | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const updateSave = useCallback(
    (next: SaveSnapshot) => {
      next.lastSyncAt = new Date().toISOString();
      setSave(next);
      syncRef.current?.saveLocal(next);
      syncRef.current?.pushSave(next).catch(console.error);
    },
    []
  );

  const resetProgress = useCallback(async () => {
    try {
      const fresh = await syncRef.current?.resetProgress();
      if (fresh) {
        setSave(fresh);
        showToast('Progresso resetado');
        return true;
      }
    } catch {
      /* fall through to local-only reset */
    }
    const fallback = createDefaultSave();
    syncRef.current?.saveLocal(fallback);
    setSave(fallback);
    showToast('Progresso resetado (local)');
    return true;
  }, [showToast]);

  useEffect(() => {
    const sync = new SyncClient(API_URL);
    syncRef.current = sync;
    // Âncora do progresso offline: último save persistido antes deste boot.
    const lastSeenAt = sync.loadLocal()?.lastSyncAt ?? null;

    const finishBoot = (s: SaveSnapshot) => {
      const { save: withOffline, report } = applyOfflineProgress(s, lastSeenAt);
      if (report) {
        setOfflineReport(report);
        sync.saveLocal(withOffline);
        sync.pushSave(withOffline).catch(console.error);
      }
      setSave(withOffline);
      setLoading(false);
    };

    sync
      .bootstrap()
      .then(finishBoot)
      .catch(() => {
        const local = sync.loadLocal();
        const fallback = local ?? createDefaultSave();
        sync.saveLocal(fallback);
        finishBoot(fallback);
        showToast('API offline — modo só local');
      });
  }, [showToast]);

  return {
    save,
    loading,
    toast,
    showToast,
    updateSave,
    resetProgress,
    offlineReport,
    clearOfflineReport: useCallback(() => setOfflineReport(null), []),
    sync: syncRef,
  };
}
