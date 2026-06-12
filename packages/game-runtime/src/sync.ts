import type { SaveSnapshot } from './types.js';
import { createNewSave, mergeSaves, saveMetadata } from './save.js';

const STORAGE_KEY = 'tbm_save_local';

/**
 * Sync opcional via HTTP REST (sem WebSocket).
 * Em produção Steam usaria a mesma API; no dev local só persiste save/mailbox
 * simulados — o jogo roda 100% no cliente (combate, drops, Covil, Lab).
 */
export class SyncClient {
  private token: string | null = null;
  private steamId = 'local-dev';

  constructor(private apiUrl: string) {}

  getToken() {
    return this.token;
  }

  async authenticate(): Promise<void> {
    const res = await fetch(`${this.apiUrl}/auth/steam`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ steamId: this.steamId }),
    });
    if (!res.ok) throw new Error('auth_failed');
    const data = await res.json();
    this.token = data.accessToken;
    this.steamId = data.steamId;
  }

  loadLocal(): SaveSnapshot | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SaveSnapshot;
    } catch {
      return null;
    }
  }

  saveLocal(snapshot: SaveSnapshot) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }

  async fetchRemote(): Promise<SaveSnapshot | null> {
    if (!this.token) await this.authenticate();
    const res = await fetch(`${this.apiUrl}/save`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.snapshot ?? null;
  }

  async bootstrap(): Promise<SaveSnapshot> {
    await this.authenticate();
    const local = this.loadLocal();
    const remote = await this.fetchRemote();
    const merged = mergeSaves(local, remote);
    merged.steamId = this.steamId;
    merged.lastSyncAt = new Date().toISOString();
    this.saveLocal(merged);
    await this._doPushSave(merged);
    return merged;
  }

  async resetProgress(): Promise<SaveSnapshot> {
    if (!this.token) await this.authenticate();
    const fresh = createNewSave(this.steamId);
    fresh.lastSyncAt = new Date().toISOString();
    this.saveLocal(fresh);
    await this._doPushSave(fresh);
    return fresh;
  }

  private _pushTimer: ReturnType<typeof setTimeout> | null = null;
  private _pendingSnapshot: SaveSnapshot | null = null;

  pushSave(snapshot: SaveSnapshot): Promise<void> {
    this._pendingSnapshot = snapshot;
    if (this._pushTimer) return Promise.resolve();
    this._pushTimer = setTimeout(() => {
      this._pushTimer = null;
      const pending = this._pendingSnapshot;
      this._pendingSnapshot = null;
      if (pending) this._doPushSave(pending).catch(console.error);
    }, 3000);
    return Promise.resolve();
  }

  private async _doPushSave(snapshot: SaveSnapshot): Promise<void> {
    if (!this.token) return;
    const blob = { ...snapshot, lastSyncAt: new Date().toISOString() };
    this.saveLocal(blob);
    try {
      const res = await fetch(`${this.apiUrl}/save`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          saveBlob: blob,
          metadata: saveMetadata(blob),
        }),
      });
      if (!res.ok) {
        console.warn(`[SyncClient] pushSave failed: ${res.status}`);
      }
    } catch (e) {
      console.warn('[SyncClient] pushSave network error:', e);
    }
  }

  async getMailbox() {
    if (!this.token) await this.authenticate();
    const res = await fetch(`${this.apiUrl}/mailbox`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items ?? [];
  }

  async claimMailbox(steamItemId: string) {
    const res = await fetch(`${this.apiUrl}/mailbox/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify({ steamItemId }),
    });
    if (!res.ok) throw new Error('claim_failed');
    return res.json();
  }

  async exportContract(payload: {
    geneSeed: string;
    speciesId: string;
    rarity: string;
    innatePassives?: string[];
    traitRolls?: Record<string, unknown>;
  }) {
    if (!this.token) await this.authenticate();
    const res = await fetch(`${this.apiUrl}/contracts/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? 'export_failed');
    }
    return res.json();
  }
}

export function createDefaultSave(): SaveSnapshot {
  return createNewSave('local-dev');
}
