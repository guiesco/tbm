# Task Bar Monsters — Game Design Document

Versão 0.2 · Referência: Task Bar Hero (TBH) · Ver matriz doc↔implementação no §16

---

## 1. Visão

**Task Bar Monsters** é um idle RPG que roda numa janela pequena fixada na barra de tarefas (Windows) ou no canto inferior da tela (macOS). O jogador comanda até **3 monstros** contra ondas de inimigos, farmando ouro, XP, baús e itens negociáveis no **Steam Community Market**.

Diferencial vs. TBH: **Contratos de Monstro** (genes) são exportáveis no mercado; treino (nível/skills) permanece na conta até exportação (reset genes-only).

---

## 2. Pilares

1. **Companion idle** — combate automático enquanto o jogador trabalha.
2. **Buildcraft** — 6 espécies, gear, Ninho Lab (fusão, sockets).
3. **Meta permanente** — Árvore do Covil (197 nós).
4. **Economia real** — Immortal+ e materiais no Steam Market.
5. **Progressão justa** — poder = Covil + gear + treino; mercado vende genes, não conta completa.

---

## 3. Core loop

```mermaid
flowchart LR
  Formation[Formacao 3 slots] --> Stage[Escolher stage Portal]
  Stage --> Combat[Combate AFK]
  Combat --> Loot[Gold XP Chests Drops]
  Loot --> Inventory[Gerir inventario]
  Inventory --> Lab[Ninho Lab]
  Inventory --> Covil[Arvore do Covil]
  Lab --> Export[Exportar genes Steam]
  Export --> Market[Steam Market]
  Market --> Mailbox[Mailbox claim]
  Mailbox --> Inventory
```

1. Montar formação (até 3 monstros desbloqueados).
2. Selecionar stage já limpo via **Portal** (canto inferior direito).
3. Combate idle na janela taskbar.
4. Abrir baús, equipar, gastar ouro no Covil.
5. Usar Ninho Lab para fusão, sockets, reciclagem.
6. Boss de ato: **Pedra de Alfa** → baú garantido.
7. Exportar itens elegíveis → Trade Ship → Market.

---

## 4. Conteúdo: Acts, stages, dificuldades

| Estrutura | Valor |
|-----------|-------|
| Acts | 3 |
| Stages por act | 10 |
| Dificuldades | Normal, Nightmare, Hell, Torment |
| Total stage IDs | 120 (`act-stage-difficulty`) |

### Desbloqueio de dificuldade

- **Nightmare**: limpar Act N no Normal.
- **Hell**: limpar Act N no Nightmare.
- **Torment**: limpar Act 3 no Hell.

### Progressão por act (narrativa)

| Act | Tema | Mecânica nova |
|-----|------|----------------|
| 1 | Covil abandonado | Físico puro, tutorial Covil/Lab |
| 2 | Pântano tóxico | Resistências elementais, Pedras de Alfa frequentes |
| 3 | Abismo | Sockets Immortal+, farm Market, bosses Torment |

Dados completos: [`packages/game-data/data/stages.json`](../../packages/game-data/data/stages.json).

---

## 5. As seis espécies jogáveis

Desbloqueio in-game: **500 gold** por espécie (primeira grátis na criação de conta).

| ID | Nome | Role (ref. TBH) | Elemento | Arma principal |
|----|------|-----------------|----------|----------------|
| `bulwark` | Bulwark | Knight — tank | Physical | Carapaça / escudo |
| `sporeling` | Sporeling | Priest — heal/buff | Nature | Esporos |
| `emberling` | Emberling | Sorcerer — AoE | Fire | Brasa |
| `stingwing` | Stingwing | Ranger — ASPD DPS | Physical (ranged) | Ferrão |
| `trapjaw` | Trapjaw | Hunter — traps/CC | Cold | Mandíbula armadilha |
| `ragehorn` | Ragehorn | Slayer — burst melee | Chaos | Chifre |

### Skills por espécie (7 ativas + passivas)

Ver [`packages/game-data/data/species.json`](../../packages/game-data/data/species.json).

**Bulwark** — `shell_guard` (aura redução física), `ram_attack` (base), `dash_slam`, `vengeance_strike`, `thorn_wall`, `unyielding` (passiva HP), `alpha_roar` (ultimate).

**Sporeling** — `spore_touch` (base heal/dmg nature), `mycelium_blessing` (buff ATK party), `ward_spores`, `regrowth`, `sanctuary_cloud`, `wrath_spore` (dmg), `revive_mycelium` (ressurreição party).

**Emberling** — `ember_bolt`, `fireball`, `hydra_moss` (summon), `ice_spore` (híbrido slow), `lightning_larva`, `meteor_bloom`, `ash_storm` (AoE fire).

**Stingwing** — `sting` (base ranged), `barrage`, `pierce_dive`, `spread_sting`, `swift_wing` (buff speed), `rain_stings`, `skewer`.

**Trapjaw** — `snap` (base), `frost_trap`, `shock_trap`, `turret_hatch`, `explosive_lure`, `frost_bolt`, `quick_reset` (CD traps).

**Ragehorn** — `gore` (base), `spin_fury`, `blood_rage`, `war_cry`, `ground_stomp`, `leap_crush`, `slam_jump`.

Skill points: 1 por nível; árvore em 3 tiers (desbloqueio nível 1 / 15 / 30).

---

## 6. Bosses por act

| Stage | Boss ID | Nome | Fases (boss-scripts.json) | Drop especial |
|-------|---------|------|---------------------------|---------------|
| 1-10 | `boss_act1_guardian` | Guardião do Covil | Slam/quake; <40% HP: frenzy + invoca slimes | Baú Act 1 + chance Contrato Rare+ |
| 2-10 | `boss_act2_hydra` | Hidra do Pântano | Bite/spit; <50% HP: poça tóxica + regeneração | Pedra de Alfa ×1 garantida + mats Marca |
| 3-10 | `boss_act3_void_maw` | Boca do Abismo | Onda do vazio + spawn larvas; <30% HP: trovão + chamado do vazio | Pedra de Alfa ×2 + Contrato Immortal+ |

As fases trocam o conjunto de skills do boss conforme o HP cai — definidas em
[`boss-scripts.json`](../../packages/game-data/data/boss-scripts.json) e aplicadas
em runtime por `applyBossPhases` (stage-runner). Variantes de dificuldade escalam
HP/dano via `generate-stages.mjs`. Spec de combate: [combat-engine-spec.md](../combat/combat-engine-spec.md).

---

## 7. Inimigos ambiente

**34 arquétipos** agrupados por act (ver `packages/game-data/data/enemies.json`).

Exemplos Act 1: `slime`, `bat`, `rat`, `spider`, `skeleton`.  
Act 2: `toxic_frog`, `marsh_wisp`, `mud_golem`, `plague_moth`.  
Act 3: `void_larva`, `abyss_knight`, `shadow_wisp`, `corrupted_treant`.

Cada arquétipo define: `act`, `element`, `attackDelivery` (melee/projectile/aoe) e,
para inimigos de Acts 2–3, 1–2 `skills` simples (ver `skills.json`).

---

## 8. UI principal (wireframes textuais)

```
┌─────────────────────────────────────────────┐
│ [Trade Ship]  Task Bar Monsters    [Mail]  │
├─────────────────────────────────────────────┤
│  [Combat viewport - 3 monsters vs wave]     │
│  HP bars · skill VFX · stage timer          │
├─────────────────────────────────────────────┤
│ Stage 2-4 Nightmare  [Portal] [Formation]   │
│ [Covil] [Lab] [Inventory] [Monsters]        │
└─────────────────────────────────────────────┘
```

- **Formation**: 3 slots (selects), desbloqueio de espécies.
- **Monsters**: nível + barra de XP, stats, equipamento por slot (arma/armadura/acessório).
- **Lab**: 6 abas — Reciclagem ♻, Fusão 9→1 ⚗, Incubação 🥚, Forja 🔨 (Marca, Limpeza,
  Runa, Selo), Oferenda 🔥 e Fusão de Monstros 🧬; abas travadas até o Lab level do gate.
- **Covil**: lista dos próximos nós compráveis com nome e efeito amigáveis.
- **Inventory**: abas Gear/Materiais/Contratos; Alt+click lock; cores de raridade.
- **Portal**: stages desbloqueados + botão de **Ascensão** quando elegível.

---

## 9. Progressão do jogador

| Sistema | Cap | Notas |
|---------|-----|-------|
| Nível monstro | 1–100 | Curva kills-based: ~144M XP / ~76k kills até o 100 (ver [balance-curves.md](./balance-curves.md)) |
| Nível conta | — | Não existe; poder = Covil |
| Lab level | 1–50+ | Gates fusão Immortal/Celestial |
| Covil | 197 nós | Gold sink principal (~3,09M gold total) |
| Ascensão | sem cap | +10% stats e recompensas por Marca (ver [endgame-prestige.md](./endgame-prestige.md)) |

Prioridade early: slot 2º monstro (2.500g) → gold/XP runas → slot 3º (40.000g) → auto-open baús → 2º skill slot (30.000g).

---

## 10. Familiares (ex-pets)

Passiva **sempre ativa**; slot na formação só cosmético.

| Familiar | Desbloqueio | Passiva |
|----------|-------------|---------|
| `familiar_slime` | 5000 kills `slime` | +2% gold |
| `familiar_moth` | 3000 kills `plague_moth` | +2% XP |
| `familiar_golem` | 2000 kills `mud_golem` | +1% drop chance |
| `familiar_ghost` | 1500 kills `shadow_wisp` | +1% offline reward |
| `familiar_bat` | 5000 kills `bat` | +1% attack speed party |
| `familiar_wisp` | 2500 kills `marsh_wisp` | +1% cast speed |
| `familiar_void` | 1000 kills `void_larva` | +1% crit chance |
| `familiar_treant` | 800 kills `corrupted_treant` | +2% max HP party |

---

## 11. Raridades e loot

Ladder (7 tiers): `common` → `uncommon` → `rare` → `legendary` → `immortal` → `arcana` → `celestial`.

- Gear Immortal+ listável no Market.
- Contrato de monstro listável Immortal+ (genes-only export); **Arcana+ exige Selo** (Lab 15+).
- Materiais e Pedras de Alfa: sempre listáveis.
- Raridade afeta stats: gear via multiplicador (1→5×), monstros +6% por tier (ver [balance-curves.md](./balance-curves.md)).

---

## 12. Áudio e arte

- Estilo pixel art 32×32 sprites, paleta “monstros fofos”.
- SFX discretos (hits, level-up, baú); mute padrão em settings.
- Música ambiente opcional off por default (não atrapalhar trabalho).

---

## 13. Monetização

- F2P base; 6 espécies desbloqueáveis com gold.
- Steam Market tax (15%) — não controlada pelo jogo.
- DLC cosmético opcional futuro (familiares skins); **sem** vender poder direto.

---

## 14. Métricas de sucesso (design)

- Retenção D7: jogador desbloqueia 2º slot e Act 2.
- % jogadores com ≥1 export Immortal até dia 30.
- Volume Market estável Act 3 (mediana preço Contrato).

---

## 15. Referências cruzadas

- Economia: [market-rules.md](../economy/market-rules.md)
- Lab/Covil: [ninho-lab-covil.md](./ninho-lab-covil.md)
- Combate: [combat-engine-spec.md](../combat/combat-engine-spec.md)
- Curvas de balanceamento: [balance-curves.md](./balance-curves.md)
- Endgame/prestígio: [endgame-prestige.md](./endgame-prestige.md)
- Dados: `packages/game-data/`

---

## 16. Matriz doc ↔ implementação

Status de cada sistema descrito neste GDD (pós-revisão 0.2):

| Sistema | Status | Onde |
|---------|--------|------|
| Combate idle (20 ticks/s, stats, skills) | ✅ Implementado | `packages/combat-engine` |
| Stages 120 (3 acts × 10 × 4 dificuldades) | ✅ Implementado | `stages.json` + `stage-runner.ts` |
| 6 espécies + skills | ✅ Implementado | `species.json`, `skills.json` |
| Bosses com fases por HP | ✅ Implementado | `boss-scripts.json` + `applyBossPhases` |
| Skills de mobs Acts 2–3 | ✅ Implementado | `enemies.json` (campo `skills`) |
| Árvore do Covil (197 nós, todos os efeitos) | ✅ Implementado | `covil-tree.json` + `covil.ts` |
| Lab — 8 funções | ✅ Implementado | `lab.ts` + `LabPanel.tsx` |
| Offline progress (cap 8h) | ✅ Implementado | `offline.ts` |
| Ascensão (prestígio) | ✅ Implementado | `ascension.ts` |
| Inventário, baús, formação | ✅ Implementado | `inventory.ts`, `drops.ts` |
| Trade Ship / Mailbox | ⚙️ Stub (API simulada, sem Steam real) | `services/api` + `sync.ts` |
| Steam Market / itemdefs | 📋 Planejado | [item-catalog.md](../steam/item-catalog.md) |
| Familiares (§10) | 📋 Planejado | — |
| Skill points / árvore por monstro (§5) | 📋 Planejado | hoje: skills por nível + `active_skill_slot` |
| Áudio (§12) | 📋 Planejado | — |
| Sprites pixel art (§12) | 📋 Planejado | hoje: formas CSS por elemento/espécie |
