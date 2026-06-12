# Itemdef Generator

Gera `itemdefs.json` e `catalog-map.json` para upload Steam Partner.

```bash
npm install
npm run generate -- --dry-run
npm run generate -- --out dist/itemdefs.json
npm run generate -- --gear-only --out dist/gear-only.json
```

Colisões de hash são deduplicadas; revisar `count` no CI se mudar algoritmo.
