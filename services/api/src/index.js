import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import { createHash } from "crypto";
import {
  validateGeneSeed,
  registerExport,
  getMailbox,
  claimMailboxItem,
  pushMailboxItem,
  putSave,
  getSave,
  randomUUID,
} from "./store.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: process.env.BODY_LIMIT || '5mb' }));

const PORT = process.env.PORT || 3888;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "missing_token" });
  }
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "invalid_token" });
  }
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "tbm-api", version: "0.1.0" });
});

/** Dev: aceita steamId direto; produção valida ticket Steam */
app.post("/auth/steam", (req, res) => {
  const { ticket, steamId: devSteamId } = req.body || {};
  const steamId = devSteamId || (ticket ? `steam_${ticket.slice(0, 8)}` : null);
  if (!steamId) {
    return res.status(400).json({ error: "ticket_or_steamId_required" });
  }
  const accessToken = jwt.sign({ steamId }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ accessToken, steamId, expiresIn: 3600 });
});

app.get("/save", auth, (req, res) => {
  const stored = getSave(req.user.steamId);
  if (!stored) {
    return res.json({
      steamId: req.user.steamId,
      saveHash: null,
      snapshot: null,
      message: "no_save_uploaded_yet",
    });
  }
  res.json({
    steamId: req.user.steamId,
    saveHash: stored.saveHash,
    snapshot: stored.snapshot,
    updatedAt: stored.updatedAt,
  });
});

app.put("/save", auth, (req, res) => {
  const { saveBlob, metadata } = req.body || {};
  if (!saveBlob) {
    return res.status(400).json({ error: "saveBlob_required" });
  }
  const saveHash = createHash("sha256")
    .update(JSON.stringify(saveBlob))
    .digest("hex");
  const covilNodeCount = metadata?.covilNodeCount ?? 0;
  if (covilNodeCount > 197) {
    return res.status(400).json({ error: "invalid_covil_count" });
  }
  const entry = putSave(req.user.steamId, saveBlob, saveHash);
  res.json({
    ok: true,
    saveHash,
    acceptedAt: entry.updatedAt,
  });
});

app.get("/mailbox", auth, (req, res) => {
  res.json({ items: getMailbox(req.user.steamId) });
});

app.post("/mailbox/claim", auth, (req, res) => {
  const { steamItemId } = req.body || {};
  if (!steamItemId) {
    return res.status(400).json({ error: "steamItemId_required" });
  }
  const item = claimMailboxItem(req.user.steamId, steamItemId);
  if (!item) {
    return res.status(404).json({ error: "not_found" });
  }
  res.json({ ok: true, item });
});

app.post("/contracts/export", auth, (req, res) => {
  const body = req.body || {};
  const {
    geneSeed,
    speciesId,
    rarity,
    innatePassives,
    traitRolls,
    exportGeneration,
  } = body;
  if (!geneSeed || !speciesId || !rarity) {
    return res.status(400).json({ error: "missing_fields" });
  }
  if (!validateGeneSeed(geneSeed, { speciesId, rarity })) {
    return res.status(403).json({ error: "invalid_gene_seed" });
  }
  const contract = registerExport(req.user.steamId, {
    speciesId,
    rarity,
    geneSeed,
    innatePassives: innatePassives || [],
    traitRolls: traitRolls || {},
    exportGeneration: exportGeneration || 1,
  });
  const steamItemId = `local_${randomUUID()}`;
  pushMailboxItem(req.user.steamId, {
    steamItemId,
    itemdefId: 106000 + (speciesId.length % 90),
    gamePayload: contract,
    deliveredAt: new Date().toISOString(),
  });
  res.json({
    ok: true,
    contract,
    steamGrant: {
      itemdefId: 106000 + (speciesId.length % 90),
      dynamicAttributes: contract,
      steamItemId,
    },
  });
});

if (process.env.NODE_ENV !== "production") {
  app.post("/mailbox/seed-dev", auth, (req, res) => {
    const {
      speciesId = "bulwark",
      rarity = "immortal",
      geneSeed,
    } = req.body || {};
    const seed =
      geneSeed ||
      createHash("sha256")
        .update(`${speciesId}:${rarity}`)
        .digest("hex")
        .slice(0, 32);
    const steamItemId = `local_${randomUUID()}`;
    pushMailboxItem(req.user.steamId, {
      steamItemId,
      itemdefId: 106001,
      gamePayload: { speciesId, rarity, geneSeed: seed },
      deliveredAt: new Date().toISOString(),
    });
    res.json({ ok: true, steamItemId });
  });
}

app.post("/contracts/activate", auth, (req, res) => {
  const { geneSeed, steamItemId } = req.body || {};
  if (!geneSeed) {
    return res.status(400).json({ error: "geneSeed_required" });
  }
  const boundUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  res.json({
    ok: true,
    instanceId: randomUUID(),
    boundUntil,
    steamItemId,
  });
});

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'payload_too_large' });
  }
  res.status(500).json({ error: 'internal_error' });
});

app.listen(PORT, () => {
  console.log(`TBM API listening on http://localhost:${PORT}`);
});
