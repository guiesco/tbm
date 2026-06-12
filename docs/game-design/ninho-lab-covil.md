# Ninho Lab e Árvore do Covil

Especificação funcional espelhando o Hero-dric Cube e a Rune Tree do TBH.

---

## Ninho Lab — 8 funções

Desbloqueio: conta atinge **nível 4** no primeiro monstro (igual Cube TBH).

Implementação: [`packages/game-runtime/src/lab.ts`](../../packages/game-runtime/src/lab.ts);
gates em [`lab-config.json`](../../packages/game-data/data/lab-config.json).

| ID | Nome UI | TBH equivalente | Unlock Lab Lv | Descrição (implementada) |
|----|---------|-----------------|---------------|--------------------------|
| `fusion` | Fusão | Synthesis | 1 | 9 itens mesma raridade → 1 item rarity↑; stats = 70% média dos inputs + roll novo |
| `recycle` | Reciclagem | Alchemy | 1 | Converte gear em gold por raridade (10→8.000); lock Alt+click protege itens |
| `incubate` | Incubação | Crafting | 3 | Contrato + Ovo de Incubação → monstro **nível 5**; Arcana+ consome também Pedra de Alfa |
| `mark` | Marcas | Decoration | 5 | Esporo de Marca → **+10% stats** permanentes em gear Uncommon+ (1× por item) |
| `cleanse` | Limpeza | Removal | 5 | Gel de Slime ×2 (ou Fragmento do Vazio) → **reroll dos stats** do gear |
| `offering` | Oferenda | Offering | 8 | Queima moedas/fragmentos por gold (750–7.500) |
| `rune_grave` | Runas gravadas | Engraving | 10 | Icor Rúnico → bônus flat permanente em gear Immortal+ (1× por item) |
| `seal` | Selos | Inscription | 15 | Pó de Selo → sela contrato Arcana+, requisito para exportação |

### Gates de fusão (Lab level)

| Lab Lv | Desbloqueio |
|--------|-------------|
| 1 | Fusão até Legendary |
| 10 | Fusão Immortal |
| 25 | Fusão Arcana |
| 50 | Fusão Celestial |

XP do Lab: ganha ao usar qualquer função (tabela em `packages/game-data/data/lab-config.json`).

### Regras de fusão

- Entrada: exatamente **9** itens de gear, mesma `rarity`.
- Saída: 1 item de raridade imediatamente superior; stats = média dos inputs ×0,7 + roll
  (`fusionStats` em `balance-config.json`) — inputs bons produzem outputs melhores.
- Contratos de monstro: só entram na **Fusão de Monstros** (Lab 30+): 2 contratos
  Immortal+ → 1 contrato; Núcleo de Fusão garante +1 raridade (senão 15% de chance).

### Incubação

- Consome 1 contrato + 1 **Ovo de Incubação**; contratos Arcana+ consomem também
  1 **Pedra de Alfa** (receita de alto tier).
- Resultado: o monstro do contrato entra na conta já no **nível 5** (vs nível 1 da
  ativação normal).

---

## Árvore do Covil — 197 nós

Acesso: primeiro monstro **nível 3**. Moeda: **gold**. Compras permanentes na conta.

Estrutura em `packages/game-data/data/covil-tree.json`.

### Ramificações (direção compass)

```mermaid
flowchart TB
  Center[Rune of War - raiz]
  Center --> South[Comando - slots party]
  Center --> NW[Ouro]
  Center --> NE[Baús]
  Center --> SW[XP monstros]
  Center --> SE[Combate global]
  Center --> North[Stash e automação]
  South --> Slot2[Slot 2 - 2500 gold]
  South --> Slot3[Slot 3 - 40000 gold]
  South --> SkillSlot[2o slot skill ativa - 30000 gold]
  North --> AutoOpen[Auto-abrir baús]
```

### Prioridade recomendada (beginner)

1. **Comando** — slot 2º monstro (2.500g)
2. **NW** — gold kill / boss / recycle bonus
3. **SW** — XP monstros
4. **Slot 3** — 40.000 gold
5. **Norte** — auto-open common (300s CD) + boss (600s CD)
6. **NE** — drop chance chests
7. **SE** — ATK/Armor/Speed party
8. **Despertar** — 3º slot skill ativa (30.000 gold; base 2 slots por criatura)

### Categorias de nós (197 total)

| branchId | Nome | Foco | Nós |
|----------|------|------|-----|
| `center_war` | Guerra (raiz) | Hub + recompensas offline | 18 |
| `south_command` | Comando | Slots formação, skill slot, stats | 20 |
| `south_expansion` | Expansão | Pré-requisitos slot 3 | 3 |
| `north_stash` | Arsenal | Inventário, auto-open | 28 |
| `northwest_gold` | Veio de Ouro | Gold kill/boss/recycle | 32 |
| `northeast_chest` | Tesouro | Drop chance, slots de baú | 32 |
| `southwest_xp` | Crescimento | XP monstros, recycle XP | 32 |
| `southeast_combat` | Instinto | ATK/Armor/Speed do time | 32 |

Custo total da árvore: **~3,09M gold**.

### Nós críticos (IDs fixos)

| nodeId | Custo gold | Efeito |
|--------|------------|--------|
| `covil_war_1` | 100 | Desbloqueia ramos |
| `covil_growth_1` | 200 | Pré-slot 2 (+1% HP) |
| `covil_command_1` | 2.500 | **2º slot formação** |
| `covil_expansion_1` | 8.000 | Path slot 3 |
| `covil_expansion_2` | 25.000 | Path slot 3 |
| `covil_command_slot3` | 40.000 | **3º slot formação** |
| `covil_awakening_1` | 30.000 | **3º slot skill ativa** |
| `covil_stash_20` | 17.500 | Auto-open common chest 300s |
| `covil_stash_21` | 18.300 | Auto-open boss chest 600s |

Nós incrementais: +1% a +5% por tier, custo exponencial por profundidade no branch.
Todos os tipos de efeito são aplicados pelo runtime (`covil.ts` — `getCovilBonuses`).

### Offline (ramo Guerra)

- Base: até **8h** de recompensa, a 25% da eficiência do farm ativo
  (ver [balance-curves.md](./balance-curves.md) §5).
- 16 nós `offline_reward_percent` no ramo Guerra: 8 de gold + 8 de XP, **+6% cada**
  (até +48%/+48%).
- Relatório de retorno exibido ao reabrir o app (`applyOfflineProgress`).

---

## Integração economia

- Bônus Covil **nunca** serializados em Contrato de Monstro.
- Lab level **nunca** exportável.
- Listar gear no Market: stats de socket removidos antes; wipe de buffs Lab no export.

Ver [market-rules.md](../economy/market-rules.md).
