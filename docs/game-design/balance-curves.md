# Balance Curves — Task Bar Monsters

Racional dos números por trás da progressão. Fonte única dos parâmetros:
[`packages/game-data/data/balance-config.json`](../../packages/game-data/data/balance-config.json).
Validação: `npm run sim:balance` (script em `packages/game-runtime/scripts/simulate-balance.mjs`).

---

## 1. Curva de XP (nível 1–100)

Gerada por [`generate-xp-table.mjs`](../../packages/game-data/scripts/generate-xp-table.mjs),
derivada de **kills por nível** em vez de XP total arbitrário:

```
xpToNext(L) = targetKills(L) × xpPerKill(L)
```

- `targetKills` cresce suave: ~12 kills no nível 1, ~150 no nível 50, ~550 no nível 99.
- `xpPerKill` de referência escala com o nível recomendado do conteúdo da faixa.

| Métrica | Valor |
|---------|-------|
| XP total até o nível 100 | ~143,6M (antes: ~2B) |
| Kills totais até o 100 | ~75.800 |
| `xpToNext` nível 10 | 10.800 |
| `xpToNext` nível 50 | 780.000 |
| `xpToNext` nível 99 | ~5,49M |

XP por kill em runtime: `xpPerKillBase (50) + recommendedLevel × xpPerKillPerStageLevel (25)`,
multiplicado por bônus de Covil (`monster_xp`) e Ascensão.

---

## 2. Economia de gold

### Faucets (entrada)

| Fonte | Fórmula / valor |
|-------|------------------|
| Gold por kill | min: `5 + 3×stage + 5×act`, max: `15 + 5×stage + 10×act`, × mult de dificuldade (1 / 1.25 / 1.6 / 2) |
| Stage clear | `(60 + 15×stage) × stageClearDifficultyMult` (1 / 1.4 / 1.9 / 2.6) |
| Reciclagem | Por raridade: 10 / 25 / 80 / 250 / 800 / 2.500 / 8.000 |
| Oferenda (Lab 8+) | Moedas e fragmentos → 750–7.500 gold |
| Offline | Ver §5 |

### Sinks (saída)

| Sink | Custo |
|------|-------|
| Árvore do Covil (197 nós) | **~3,09M gold total**; slot 2 = 2.500, slot 3 = 40.000, awakening = 30.000 |
| Desbloqueio de espécies | 500 gold cada (5 espécies; a 1ª é grátis) |
| Taxa de exportação | Por raridade: 500 → 50.000 (ver `exportTaxByRarity`) |
| Fusão 9→1 | Remove 9 itens do ecossistema (sem custo gold) |

Alvo de pacing: o jogador deve completar ~⅓ da árvore do Covil ao fim do Act 3 Normal,
e o custo total da árvore corresponde a algumas dezenas de horas de farm em Hell/Torment.

---

## 3. Scaling de stats

O poder do time é o produto de camadas independentes:

```
stat = base(species, level)
     × (1 + covilStatBonus)        — nós stat_all/attack/armor/speed (~+60–90% árvore cheia)
     × (1 + 0.06 × tierRaridade)   — raridade do monstro acima de common
     × (1 + 0.10 × marcasAscensão) — prestígio
     + gear (flat, escala com level e raridade do item)
```

- `levelScalePerLevel = 0.08`: cada nível dá +8% sobre os stats base da espécie.
- Gear: `rollGearStats` usa `gearDropStats` — base + spread, × `(1 + 0.04×level)` ×
  multiplicador de raridade (1 → 5 do common ao celestial).
- Fusão 9→1: stats do output = 70% média dos inputs + roll novo (premia inputs bons).

### Inimigos (generate-stages.mjs)

- HP/dano crescem por stage e act com `earlySoftener` nos primeiros stages do Act 1.
- Multiplicadores de dificuldade (dano): Nightmare ~1.35, Hell ~1.8, Torment ~2.4.
- Bosses: `hpScale` ~6–8×, `dmgScale` ~1.6–2× sobre o mob do stage.

---

## 4. TTK e pacing alvo (validado por simulação)

| Conteúdo | TTK por mob | Observação |
|----------|------------|------------|
| Act 1 Normal early | 1–3 s | Tutorial, sem wall |
| Act 3 Normal | 3–6 s | Com Covil parcial + gear da faixa |
| Act 1 Nightmare | 4–8 s | Re-clear com time mais forte |
| Act 3 Torment | 8–15 s (mobs), 60–120 s (boss) | Exige Covil avançado + gear Immortal+ |

Derrota tem consequência leve: cooldown de **5 s** de respawn (evita mascarar walls).

---

## 5. Offline progress

Implementação: [`packages/game-runtime/src/offline.ts`](../../packages/game-runtime/src/offline.ts).

- Cap: **8h** (`OFFLINE_CAP_MS`).
- Eficiência base: **25%** do farm ativo, assumindo 1 kill / 4 s.
- Ganhos: gold médio do stage ativo + XP por kill — **sem** drops de item/baú.
- Nós `offline_reward_percent` do Covil (ramo war): 8 nós de gold + 8 de XP,
  +6% cada → até **+48%** gold e **+48%** XP offline.
- Ausência mínima para relatório: 60 s.

---

## 6. Raridades (7 tiers)

`common → uncommon → rare → legendary → immortal → arcana → celestial`

| Uso | Efeito da raridade |
|-----|--------------------|
| Gear | Multiplicador de stats 1 / 1.2 / 1.5 / 2 / 2.7 / 3.6 / 5 |
| Monstros (contratos) | +6% stats por tier acima de common |
| Reciclagem | Gold por tier (§2) |
| Market | Exportável a partir de Immortal; Arcana+ exige Selo (Lab 15+) |

---

## 7. Como re-validar após mudanças

```bash
npm run generate:stages --workspace @tbm/game-data   # regenera stages.json
npm run generate:xp --workspace @tbm/game-data        # regenera xp-table.json
npm run generate:covil --workspace @tbm/game-data     # regenera covil-tree.json
npm run sim:balance                                   # TTK, gold/h, XP/h, kills/level
npm test --workspace @tbm/game-runtime
```

O simulador monta um time de referência (nível, gear e Covil proporcionais ao stage)
e reporta TTK por onda, gold/hora, XP/hora e kills por nível — compare com as tabelas
deste documento antes de commitar mudanças de balanceamento.
