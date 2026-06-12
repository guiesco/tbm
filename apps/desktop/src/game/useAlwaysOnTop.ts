import { useEffect } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

/** Reaplica always-on-top quando a janela perde foco, sem mover a posição. */
export function useAlwaysOnTop() {
  useEffect(() => {
    if (!isTauri()) return;

    let unlisten: (() => void) | undefined;

    getCurrentWindow()
      .onFocusChanged(({ payload: focused }) => {
        if (!focused) {
          invoke('ensure_always_on_top').catch(console.error);
        }
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(console.error);

    return () => {
      unlisten?.();
    };
  }, []);
}
