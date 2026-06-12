#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const gearOnly = args.includes('--gear-only');
const outIdx = args.indexOf('--out');
const outPath = outIdx >= 0 ? args[outIdx + 1] : join(__dirname, '../dist/itemdefs.json');

const GEAR_TYPES = [
  'claw', 'fang', 'shell', 'carapace', 'hide', 'gloves', 'boots', 'amulet',
  'ring', 'bracer', 'orb', 'tome', 'bolt', 'trap_core', 'stinger', 'helmet',
  'tail_guard', 'nest_charm', 'earring', 'relic',
];
const RARITIES = [
  'common', 'uncommon', 'rare', 'legendary', 'immortal', 'arcana',
  'beyond', 'celestial', 'divine', 'cosmic',
];
const BRACKETS = ['1-15', '16-30', '31-45', '46-60', '61-75', '76-90', '91-100'];
const SPECIES = ['bulwark', 'sporeling', 'emberling', 'stingwing', 'trapjaw', 'ragehorn'];
const MATERIALS = [
  'slime_gel', 'void_shard', 'pedra_alfa', 'mark_spore', 'rune_ichor', 'seal_dust',
  'incubate_egg', 'fusion_core', 'offering_coin_common', 'offering_coin_legendary',
];

const APP_ID = 'APP_ID_TBD';
const GEAR_BASE = 100000;
const MAT_BASE = 105000;
const CONTRACT_BASE = 106000;

function hashId(key, base, mod) {
  const h = parseInt(createHash('sha256').update(key).digest('hex').slice(0, 8), 16);
  return base + (h % mod);
}

const itemdefs = [];
const catalogMap = {};

// Gear procedural
for (const gearType of GEAR_TYPES) {
  for (const rarity of RARITIES) {
    for (const levelBracket of BRACKETS) {
      for (let rollIndex = 0; rollIndex < 36; rollIndex++) {
        const proceduralKey = `${gearType}:${rarity}:${levelBracket}:${rollIndex}`;
        const itemdefid = hashId(proceduralKey, GEAR_BASE, 5000);
        const entry = {
          itemdefid,
          type: 'item',
          name: `${rarity} ${gearType} (${levelBracket}) #${rollIndex}`,
          appid: APP_ID,
          tradable: rarityIndex(rarity) >= rarityIndex('immortal'),
          marketable: rarityIndex(rarity) >= rarityIndex('immortal'),
          tags: `gear;${rarity};${gearType}`,
          game_data: { gearType, rarity, levelBracket, rollIndex, proceduralKey },
        };
        itemdefs.push(entry);
        catalogMap[proceduralKey] = itemdefid;
      }
    }
  }
}

function rarityIndex(r) {
  return RARITIES.indexOf(r);
}

if (!gearOnly) {
  MATERIALS.forEach((materialKey, i) => {
    const itemdefid = MAT_BASE + i;
    itemdefs.push({
      itemdefid,
      type: 'item',
      name: materialKey,
      appid: APP_ID,
      tradable: true,
      marketable: true,
      stackable: true,
      tags: `material;${materialKey}`,
      game_data: { materialKey },
    });
    catalogMap[`mat:${materialKey}`] = itemdefid;
  });

  for (const speciesId of SPECIES) {
    for (const rarity of ['immortal', 'arcana', 'beyond', 'celestial', 'divine', 'cosmic']) {
      const key = `contract:${speciesId}:${rarity}`;
      const itemdefid = CONTRACT_BASE + hashId(key, 0, 99);
      itemdefs.push({
        itemdefid,
        type: 'item',
        name: `Contract ${speciesId} (${rarity})`,
        appid: APP_ID,
        tradable: true,
        marketable: true,
        tags: `contract;${speciesId};${rarity}`,
        game_data: { speciesId, rarity, template: true },
      });
      catalogMap[key] = itemdefid;
    }
  }
}

const deduped = dedupeByItemdefId(itemdefs);

if (dryRun) {
  console.log(`Would emit ${deduped.length} itemdefs (${Object.keys(catalogMap).length} catalog keys)`);
} else {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify({ version: '0.1.0', count: deduped.length, itemdefs: deduped }, null, 2));
  writeFileSync(
    join(dirname(outPath), 'catalog-map.json'),
    JSON.stringify(catalogMap, null, 2)
  );
  console.log(`Wrote ${deduped.length} itemdefs to ${outPath}`);
}

function dedupeByItemdefId(list) {
  const seen = new Map();
  for (const e of list) {
    if (!seen.has(e.itemdefid)) seen.set(e.itemdefid, e);
  }
  return [...seen.values()];
}
