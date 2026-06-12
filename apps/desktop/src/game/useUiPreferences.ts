import { useCallback, useEffect, useState } from 'react';
import {
  applyUiScale,
  loadUiPreferences,
  saveUiPreferences,
  type UiScale,
} from './uiPreferences';

export function useUiPreferences() {
  const [uiScale, setUiScaleState] = useState<UiScale>(() => loadUiPreferences().uiScale);

  useEffect(() => {
    applyUiScale(uiScale);
  }, [uiScale]);

  const setUiScale = useCallback((scale: UiScale) => {
    setUiScaleState(scale);
    saveUiPreferences({ uiScale: scale });
    void applyUiScale(scale);
  }, []);

  return { uiScale, setUiScale };
}
