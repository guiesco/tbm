import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

export async function closeAppWindow(): Promise<void> {
  if (!isTauri()) return;
  await getCurrentWindow().close();
}
