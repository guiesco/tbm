import type { PointerEvent } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

const NO_DRAG =
  'button, a, input, select, textarea, [data-no-drag], .panel-body, .panel-scroll';

export function onWindowDragPointerDown(e: PointerEvent): void {
  if (!isTauri()) return;
  if (e.button !== 0) return;
  if ((e.target as HTMLElement).closest(NO_DRAG)) return;
  void getCurrentWindow().startDragging();
}
