import { createNewSave, mergeSaves, saveMetadata } from './save.js';
const STORAGE_KEY = 'tbm_save_local';
/**
 * Sync opcional via HTTP REST (sem WebSocket).
 * Em produção Steam usaria a mesma API; no dev local só persiste save/mailbox
 * simulados — o jogo roda 100% no cliente (combate, drops, Covil, Lab).
 */
export class SyncClient {
    apiUrl;
    token = null;
    steamId = 'local-dev';
    constructor(apiUrl) {
        this.apiUrl = apiUrl;
    }
    getToken() {
        return this.token;
    }
    async authenticate() {
        const res = await fetch(`${this.apiUrl}/auth/steam`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ steamId: this.steamId }),
        });
        if (!res.ok)
            throw new Error('auth_failed');
        const data = await res.json();
        this.token = data.accessToken;
        this.steamId = data.steamId;
    }
    loadLocal() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw)
                return null;
            return JSON.parse(raw);
        }
        catch {
            return null;
        }
    }
    saveLocal(snapshot) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    }
    async fetchRemote() {
        if (!this.token)
            await this.authenticate();
        const res = await fetch(`${this.apiUrl}/save`, {
            headers: { Authorization: `Bearer ${this.token}` },
        });
        if (!res.ok)
            return null;
        const data = await res.json();
        return data.snapshot ?? null;
    }
    async bootstrap() {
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
    async resetProgress() {
        if (!this.token)
            await this.authenticate();
        const fresh = createNewSave(this.steamId);
        fresh.lastSyncAt = new Date().toISOString();
        this.saveLocal(fresh);
        await this._doPushSave(fresh);
        return fresh;
    }
    _pushTimer = null;
    _pendingSnapshot = null;
    pushSave(snapshot) {
        this._pendingSnapshot = snapshot;
        if (this._pushTimer)
            return Promise.resolve();
        this._pushTimer = setTimeout(() => {
            this._pushTimer = null;
            const pending = this._pendingSnapshot;
            this._pendingSnapshot = null;
            if (pending)
                this._doPushSave(pending).catch(console.error);
        }, 3000);
        return Promise.resolve();
    }
    async _doPushSave(snapshot) {
        if (!this.token)
            return;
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
        }
        catch (e) {
            console.warn('[SyncClient] pushSave network error:', e);
        }
    }
    async getMailbox() {
        if (!this.token)
            await this.authenticate();
        const res = await fetch(`${this.apiUrl}/mailbox`, {
            headers: { Authorization: `Bearer ${this.token}` },
        });
        if (!res.ok)
            return [];
        const data = await res.json();
        return data.items ?? [];
    }
    async claimMailbox(steamItemId) {
        const res = await fetch(`${this.apiUrl}/mailbox/claim`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.token}`,
            },
            body: JSON.stringify({ steamItemId }),
        });
        if (!res.ok)
            throw new Error('claim_failed');
        return res.json();
    }
    async exportContract(payload) {
        if (!this.token)
            await this.authenticate();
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
            throw new Error(err.error ?? 'export_failed');
        }
        return res.json();
    }
}
export function createDefaultSave() {
    return createNewSave('local-dev');
}
