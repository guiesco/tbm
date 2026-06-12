import { invoke, isTauri } from '@tauri-apps/api/core';

export const BASE_WIDTH = 440;
export const BASE_HEIGHT = 280;

export const UI_SCALE_OPTIONS = [0.9, 1, 1.1, 1.25, 1.5] as const;
export type UiScale = (typeof UI_SCALE_OPTIONS)[number];

const STORAGE_KEY = 'tbm.ui.prefs';
const DEFAULT_SCALE: UiScale = 1;

export interface UiPreferences {
  uiScale: UiScale;
}

function isUiScale(value: number): value is UiScale {
  return (UI_SCALE_OPTIONS as readonly number[]).includes(value);
}

export function loadUiPreferences(): UiPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { uiScale: DEFAULT_SCALE };
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    if (typeof parsed.uiScale === 'number' && isUiScale(parsed.uiScale)) {
      return { uiScale: parsed.uiScale };
    }
  } catch {
    /* ignore corrupt prefs */
  }
  return { uiScale: DEFAULT_SCALE };
}

export function saveUiPreferences(prefs: UiPreferences): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function scaledWindowSize(scale: UiScale): { width: number; height: number } {
  return {
    width: Math.round(BASE_WIDTH * scale),
    height: Math.round(BASE_HEIGHT * scale),
  };
}

export function applyUiScaleCss(scale: UiScale): void {
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', String(scale));
  root.style.setProperty('--base-w', `${BASE_WIDTH}px`);
  root.style.setProperty('--base-h', `${BASE_HEIGHT}px`);
}

export async function applyUiScale(scale: UiScale): Promise<void> {
  applyUiScaleCss(scale);
  if (!isTauri()) return;

  const { width, height } = scaledWindowSize(scale);
  try {
    await invoke('set_window_size', { width, height });
    await invoke('dock_to_taskbar');
  } catch (err) {
    console.error('applyUiScale:', err);
  }
}

export function formatUiScaleLabel(scale: UiScale): string {
  return `${Math.round(scale * 100)}%`;
}
