# Economia e Steam Market — Task Bar Monsters

Versão 0.1 · Genes-only export para Contratos de Monstro.

---

## 1. Três camadas de poder

| Camada | Vendável? | Exemplos |
|--------|-----------|----------|
| Conta | Não | Árvore do Covil, Lab level, stages, slots |
| Treino | Não (reset no export) | Nível 1–100, skill points, gear equipado |
| Genes | Sim (Contrato) | speciesId, rarity, geneSeed, passivas, traitRolls |

Quem compra um Contrato **re-treina** do zero; quem farmou mantém vantagem em Covil + gear + conhecimento de stages.

---

## 2. Itens listáveis no Community Market

| Categoria | Gate mínimo | Pré-listagem |
|-----------|-------------|--------------|
| Gear | `rarity >= immortal` | Sockets vazios; gear desequipado; sem pending Lab buff |
| Material (todos tipos) | Sempre | Stackable; itemdef por materialKey |
| Pedra de Alfa (`boss_key`) | Sempre | — |
| Contrato de Monstro | `rarity >= immortal` | Export genes-only; **Arcana+ requer Selo** (Lab 15+); cooldown 24h pós-deploy |
| Moeda de Oferenda | Por rarity | — |
| Marca / Runa grave / Selo (mat) | Sempre | — |

**Não listar** (usar Reciclagem ou Fusão): Common–Rare gear; Legendary salvo exceção de centavos; Contratos abaixo de Immortal.

---

## 3. Fluxo de exportação — Contrato (genes-only)

```mermaid
sequenceDiagram
  participant Player
  participant Game
  participant API
  participant Steam

  Player->>Game: Exportar monstro
  Game->>Game: Validar rarity Immortal+
  Game->>Game: Validar cooldown 24h deploy
  Game->>Game: Strip gear e sockets N/A
  Game->>API: POST /contracts/export geneSeed
  API->>API: Validar geneSeed em drop tables
  API-->>Game: OK + exportGeneration
  Game->>Game: Criar MonsterContract zerar instancia ou remover
  Game->>Steam: Grant itemdef contrato
```

### Regras

1. Copiar: `speciesId`, `rarity`, `geneSeed`, `innatePassives`, `traitRolls`, `visualVariant`.
2. Zerar: `level`, `xp`, `skillPointsAllocated`; remover da formação.
3. Incrementar `exportGeneration` (auditoria anti-dupe).
4. Taxa gold por raridade (`exportTaxByRarity` em `balance-config.json`):
   Immortal 10.000 · Arcana 25.000 · Celestial 50.000.
5. Contratos Arcana+ precisam estar **selados** (função Selo do Lab) — validação
   `validateContractExport` no cliente e na API.
6. Primeira ativação de contrato comprado: `boundAccountId` por 24h — não pode re-exportar até expirar.

---

## 4. Fluxo gear e materiais (espelho TBH)

1. **Limpeza** no Lab — destrói material do socket (não recupera).
2. Drag para **Trade Ship** → inventário Steam.
3. Listar no Market; stats de socket/Lab **não** vão na listagem.
4. Compra / delist → **Mailbox** in-game (refresh ~10s).
5. Revenda bloqueada **7 dias** após compra (regra Steam).

---

## 5. marketScore (estimativa UI)

```
rarityWeight = { common:0, ..., immortal:100, arcana:200, celestial:500 }[rarity]
marketScore = rarityWeight
  + sum(traitRolls[t].tier * 10)
  + innatePassives.length * 15
  + speciesMetaMultiplier(speciesId, seasonId)
```

`seasonId` opcional para metas rotativas (Act 2 nature, Act 3 chaos). Não altera stats in-game.

---

## 6. Sinks e faucets

| Sink | Descrição |
|------|-----------|
| Covil nodes | 197 nós gold — principal |
| Export tax | Gold por export Contrato |
| Limpeza sockets | Gold + destruição material |
| Fusão 9→1 | Remove 9 itens do ecossistema |
| Fusão de Monstros (Lab 30+) | Consome 2 Contratos Immortal |
| Pedra de Alfa | Boss chest Act 2+ |
| Steam fee | 15% em vendas |

| Faucet | Descrição |
|--------|-----------|
| Stage farm | Gold, XP, gear, mats |
| Reciclagem | Gold de lixo |
| Offline 8h | Gold/XP capped |
| Boss chests | Contratos, Immortal gear |
| Market compra | Itens entram via Mailbox |

---

## 7. Anti-P2W

| Risco | Mitigação |
|-------|-----------|
| Comprar monstro max treinado | Genes-only; treino não exporta |
| Comprar conta forte | Covil não vendável |
| Flip instantâneo | 7d Steam lock + 24h bind pós-compra + 24h export cooldown |
| Contrato duplicado hack | Servidor valida `geneSeed` + `exportGeneration` |
| Save edit | Hash save + ban Market |
| Gear com socket listado | Bloqueio cliente + rejeição API |

---

## 8. Progressão vs. mercado por fase

| Fase | Farm | Mercado |
|------|------|---------|
| Act 1 Normal | Slots Covil, Rare gear | Ignorar |
| Act 2 Nightmare | Pedras de Alfa, mats Marca | Mats + primeiros Immortal |
| Act 3 Hell/Torment | Loot/min no melhor stage clear rápido | Contratos, gear Immortal+, mats gravação |

---

## 9. Fusão de Monstros (sink endgame)

- Requisitos: Lab ≥ 30; 2× Contrato Immortal mesmo species ou combinação permitida.
- Saída: 1 Contrato filho — genes = média trait tiers + mutação 15% tier up.
- Contratos consumidos **destruídos** (Steam revoke ou burn in-game).

---

## 10. Integração `steam-bridge`

Ver pacote [`packages/steam-bridge`](../../packages/steam-bridge/) — `MarketRules.canList(item)` implementa tabelas deste documento.
