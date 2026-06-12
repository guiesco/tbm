import type { SaveSnapshot } from './types.js';
/**
 * Sync opcional via HTTP REST (sem WebSocket).
 * Em produção Steam usaria a mesma API; no dev local só persiste save/mailbox
 * simulados — o jogo roda 100% no cliente (combate, drops, Covil, Lab).
 */
export declare class SyncClient {
    private apiUrl;
    private token;
    private steamId;
    constructor(apiUrl: string);
    getToken(): string | null;
    authenticate(): Promise<void>;
    loadLocal(): SaveSnapshot | null;
    saveLocal(snapshot: SaveSnapshot): void;
    fetchRemote(): Promise<SaveSnapshot | null>;
    bootstrap(): Promise<SaveSnapshot>;
    resetProgress(): Promise<SaveSnapshot>;
    private _pushTimer;
    private _pendingSnapshot;
    pushSave(snapshot: SaveSnapshot): Promise<void>;
    private _doPushSave;
    getMailbox(): Promise<any>;
    claimMailbox(steamItemId: string): Promise<any>;
    exportContract(payload: {
        geneSeed: string;
        speciesId: string;
        rarity: string;
        innatePassives?: string[];
        traitRolls?: Record<string, unknown>;
    }): Promise<any>;
}
export declare function createDefaultSave(): SaveSnapshot;
