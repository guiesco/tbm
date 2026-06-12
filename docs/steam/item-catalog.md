# Steam Item Catalog — Task Bar Monsters

Planejamento de geração procedural de `itemdef` para Steam Inventory.

---

## 1. Faixas de itemdef ID

| Faixa | Tipo | Qtd estimada |
|-------|------|--------------|
| 100000–104999 | Gear procedural | ~5000 |
| 105000–105199 | Materiais (fixos) | 11 (catálogo atual; faixa reservada p/ 200) |
| 106000–106099 | Contratos por species×rarity×variant | 360 |
| 107000–107050 | Moedas oferenda | 10 |
| 108000 | Pedra de Alfa (stackable) | 1 |

Total publicado fase 1: **~5500** itemdefs (Steam partner bulk upload JSON).

---

## 2. Chave procedural gear

```
proceduralKey = {gearType}:{rarity}:{levelBracket}:{rollIndex}
itemdef_id = 100000 + hash(proceduralKey) % 5000
```

- `gearType`: hoje 3 slots (weapon, armor, accessory); faixa reservada p/ até 20 tipos  
- `rarity`: 7 tiers (common → celestial)  
- `levelBracket`: `1-15`, `16-30`, … `85-100` (7 brackets)  
- `rollIndex`: 0–35 stat roll variant  

Metadata no itemdef:

```json
{
  "itemdefid": 100042,
  "type": "item",
  "name": "Immortal Claw (70-85) #12",
  "appid": "APP_ID_TBD",
  "tags": "gear;immortal;claw",
  "game_data": {
    "gearType": "claw",
    "rarity": "immortal",
    "levelBracket": "70-85",
    "rollIndex": 12
  }
}
```

---

## 3. Contratos de monstro

Não gerar 1 itemdef por geneSeed (infinito). Usar:

1. **itemdef template** por `speciesId × rarity` (18 base: 6 espécies × 3 raridades exportáveis)  
2. `game_data` JSON no instância Steam com genes completos (Steam permite dynamic attributes na instância)

Ou: itemdefs por `species × rarity × passiveSetHash` se partner exigir estático.

Export flow:

```
exportGeneration + geneSeed → GrantItem(templateId, { dynamic: MonsterContract })
```

Validação servidor: `geneSeed` ∈ registry de drops.

---

## 4. Materiais

Um itemdef por `materialKey` (11 entradas atuais em `packages/game-data/data/materials-catalog.json`).

Stackable: `stackable: true`, `max_stack_size: 9999`.

---

## 5. Pipeline (`tools/itemdef-generator`)

```bash
npm run generate -- --dry-run   # stdout count
npm run generate -- --out dist/itemdefs.json
npm run generate -- --gear-only
```

Etapas:

1. Load raridades/slots de gear de `packages/game-data` (fonte: `balance-config.json`)  
2. Nested loop → procedural keys  
3. Dedupe hash collisions  
4. Emit Steam bulk format + `gameId → itemdef` map (`catalog-map.json`)  
5. CI: diff count vs. baseline  

---

## 6. Market tags (Steam)

Tags obrigatórias para filtros:

- `tradable`, `marketable`  
- `category:gear|material|contract|key`  
- `rarity:{tier}`  
- `species:{id}` (contratos)  

---

## 7. Sync in-game ↔ Steam

| Direção | Mecanismo |
|---------|-----------|
| Game → Steam | Trade Ship deposit |
| Steam → Game | Mailbox claim + `ISteamEconomy` callbacks |
| Listagem | Inventário Steam (não in-game) |

`catalog-map.json` usado por cliente para resolver ícone/nome ao claim.

---

## 8. Fase rollout

1. **Alpha**: só mats + Pedra de Alfa (121 itemdefs)  
2. **Beta**: + gear Immortal+ subset (500)  
3. **Launch**: full gear procedural + contratos  

Ver implementação: [`tools/itemdef-generator/README.md`](../../tools/itemdef-generator/README.md).
