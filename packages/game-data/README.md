# @tbm/game-data

Schemas JSON, dados estáticos e scripts de geração.

## Schemas

- `schemas/monster-instance.json`
- `schemas/monster-contract.json`
- `schemas/gear-item.json`
- `schemas/material.json`
- `schemas/stage-definition.json`
- `schemas/drop-table.json`
- `schemas/account-progress.json`
- `schemas/common.json`

## Dados

| Arquivo | Conteúdo |
|---------|----------|
| `data/species.json` | 6 espécies + skills |
| `data/stages.json` | 120 stages (gerado) |
| `data/enemies.json` | 61 arquétipos |
| `data/covil-tree.json` | 197 nós (gerado) |
| `data/lab-config.json` | 8 funções Lab |
| `data/drop-tables-sample.json` | Amostra drop tables |

## Scripts

```bash
npm install
npm run generate:all
npm run validate
```
