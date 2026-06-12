/** In-memory store — substituir por DB em produção */
import { createHash, randomUUID } from 'crypto';

const dropRegistry = new Set([
  'a1b2c3d4e5f6789012345678abcdef01',
  'deadbeefdeadbeefdeadbeefdeadbeef',
]);

const mailboxes = new Map();
const saves = new Map();
const exportsLog = [];

export function validateGeneSeed(geneSeed, { speciesId, rarity }) {
  if (!/^[a-f0-9]{32}$/.test(geneSeed)) return false;
  if (dropRegistry.has(geneSeed)) return true;
  // Dev: allow seeds derived from species for testing
  const devSeed = createDevSeed(speciesId, rarity);
  return geneSeed === devSeed;
}

function createDevSeed(speciesId, rarity) {
  return createHash('sha256').update(`${speciesId}:${rarity}`).digest('hex').slice(0, 32);
}

export { randomUUID };

// Register dev seeds
for (const s of ['bulwark', 'sporeling', 'emberling', 'stingwing', 'trapjaw', 'ragehorn']) {
  dropRegistry.add(createDevSeed(s, 'immortal'));
}

export function registerExport(steamId, contract) {
  const entry = {
    ...contract,
    steamId,
    exportedAt: new Date().toISOString(),
    exportGeneration: contract.exportGeneration || 1,
  };
  exportsLog.push(entry);
  return entry;
}

export function getMailbox(steamId) {
  if (!mailboxes.has(steamId)) {
    mailboxes.set(steamId, []);
  }
  return mailboxes.get(steamId);
}

export function claimMailboxItem(steamId, steamItemId) {
  const box = getMailbox(steamId);
  const idx = box.findIndex((i) => i.steamItemId === steamItemId);
  if (idx < 0) return null;
  const [item] = box.splice(idx, 1);
  return item;
}

export function pushMailboxItem(steamId, item) {
  getMailbox(steamId).push(item);
}

export function putSave(steamId, snapshot, saveHash) {
  const entry = {
    snapshot,
    saveHash,
    updatedAt: new Date().toISOString(),
  };
  saves.set(steamId, entry);
  return entry;
}

export function getSave(steamId) {
  return saves.get(steamId) ?? null;
}
