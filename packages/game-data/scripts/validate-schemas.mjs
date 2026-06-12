#!/usr/bin/env node
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const ajv = new Ajv({ allErrors: true, strict: false, validateSchema: false });
addFormats(ajv);

const schemaFiles = [
  'common.json',
  'monster-instance.json',
  'monster-contract.json',
  'gear-item.json',
  'material.json',
  'stage-definition.json',
  'drop-table.json',
  'account-progress.json',
];

for (const f of schemaFiles) {
  const s = JSON.parse(readFileSync(join(root, 'schemas', f), 'utf8'));
  delete s.$schema;
  ajv.addSchema(s);
}

const stages = JSON.parse(readFileSync(join(root, 'data/stages.json'), 'utf8'));
const validateStage = ajv.getSchema('https://taskbarmonsters.local/schemas/stage-definition.json');
let ok = 0;
for (const stage of stages.stages) {
  if (!validateStage(stage)) {
    console.error('Stage invalid:', stage.id, validateStage.errors);
    process.exit(1);
  }
  ok++;
}
console.log(`Validated ${ok} stages against stage-definition schema`);

const sampleContract = {
  speciesId: 'bulwark',
  rarity: 'immortal',
  geneSeed: 'a1b2c3d4e5f6789012345678abcdef01',
  innatePassives: ['thick_hide'],
  traitRolls: { attack: { tier: 4, value: 0.12 } },
  exportGeneration: 1,
};
const validateContract = ajv.getSchema('https://taskbarmonsters.local/schemas/monster-contract.json');
if (!validateContract(sampleContract)) {
  console.error(validateContract.errors);
  process.exit(1);
}
console.log('MonsterContract sample OK');
console.log('All schema validations passed');
