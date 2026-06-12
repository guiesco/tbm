#!/usr/bin/env node
/**
 * Gera xp-table.json a partir de uma curva de "kills por level".
 *
 * Em vez de fixar um total arbitrário de XP (antes: 2B, paridade TBH) e deixar
 * o ganho por kill desalinhado, definimos quantos kills um jogador farmando um
 * stage adequado ao seu level deveria precisar para subir, e derivamos o XP:
 *
 *   xpToNext(L) = targetKills(L) × xpPerKill(stage com recommendedLevel ≈ L)
 *   xpPerKill(L) = xpPerKillBase + floor(L × xpPerKillPerStageLevel)
 *
 * Curva de kills: suave no início (levels rápidos dão sensação de progresso)
 * e crescente no endgame sem virar parede (~700 kills no level 99).
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAX_LEVEL = 100;

const balance = JSON.parse(
  readFileSync(join(__dirname, '../data/balance-config.json'), 'utf8')
);

function targetKills(level) {
  return Math.round(8 + 0.35 * Math.pow(level, 1.9));
}

function xpPerKillAtLevel(level) {
  return (
    balance.xpPerKillBase + Math.floor(level * balance.xpPerKillPerStageLevel)
  );
}

const entries = [];
let cumulative = 0;
for (let L = 1; L <= MAX_LEVEL; L++) {
  const xpToNext =
    L < MAX_LEVEL ? targetKills(L) * xpPerKillAtLevel(L) : 0;
  entries.push({ level: L, xpToNext, xpTotal: cumulative });
  cumulative += xpToNext;
}

const totalKills = Array.from({ length: MAX_LEVEL - 1 }, (_, i) =>
  targetKills(i + 1)
).reduce((a, b) => a + b, 0);

const out = {
  version: '0.2.0',
  maxLevel: MAX_LEVEL,
  curve: 'kills-based: xpToNext(L) = targetKills(L) * xpPerKill(L)',
  totalKillsToMax: totalKills,
  actualTotalXp: cumulative,
  levels: entries,
};

writeFileSync(join(__dirname, '../data/xp-table.json'), JSON.stringify(out, null, 2));
console.log(
  `Wrote xp-table.json — XP total até ${MAX_LEVEL}: ${cumulative.toLocaleString()} (~${totalKills.toLocaleString()} kills)`
);
