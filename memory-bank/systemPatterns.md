# System Patterns — Task Bar Monsters

## Arquitetura (monorepo npm workspaces)

```
apps/desktop/          Tauri 2 + React + Vite — UI e shell
packages/
  combat-engine/       Simulação pura de combate (sem I/O): stats, dano, skills, tick
  game-data/           JSONs estáticos + scripts geradores (stages, covil, xp)
  game-runtime/        Estado do jogo: save, stage-runner, covil, lab, drops, offline, ascensão
  steam-bridge/        Regras de listagem no Market
services/api/          API local (Express) — save/mailbox simulados
tools/itemdef-generator/
```

Dependências: `desktop → game-runtime → (combat-engine, game-data)`. O engine nunca
importa runtime; o runtime nunca importa UI.

## Padrões-chave

### Dados como fonte única
- **`balance-config.json`** centraliza todos os números de balanceamento (gold/kill,
  recycle, export tax, gear stats, fusão, ascensão). Runtime nunca hardcoda valores.
- Passivas declaram `auraMods` em `skills.json` — lidas via `getAuraMods()`; sem
  duplicação em código.
- Dados gerados por script (não editar na mão): `stages.json`, `covil-tree.json`,
  `xp-table.json` ← `packages/game-data/scripts/generate-*.mjs`.

### Save imutável
Todas as operações do runtime recebem `SaveSnapshot` e retornam um novo snapshot ou
`{ error: string }`. UI traduz códigos de erro para mensagens pt-BR (toasts).
`migrateSave` em `inventory.ts` recalcula campos derivados (covilStatBonus, ascensionCount).

### StageRunner (classe com estado)
`stage-runner.ts` orquestra: spawn de ondas, tick do engine, contabilização de kills
(só inimigos vivos no tick anterior — evita o bug de "corpse-kill"), drops, XP,
fases de boss (`applyBossPhases`), auto-open de baús, cooldown de derrota (5s),
e a view para a UI (floaters, vfx, hit flash via `lastHitAt`).

### Scaling multiplicativo de poder
`stat = base(species, level) × covil × raridade × ascensão + gear flat`.
Camadas independentes para cada sink ter valor próprio.

### UI
- Um componente por painel em `apps/desktop/src/components/`.
- `useGameStore` (bootstrap, localStorage + API opcional, offline report) +
  `useCombatLoop` (tick do runner).
- Helpers de exibição em `apps/desktop/src/game/format.ts` (formatNumber pt-BR,
  nomes de espécies/materiais/raridades/slots).
- CSS monolítico com variables em `styles.css`; classes `rarity-*` e `rarity-text-*`.

## Validação

- Testes node: `npm test --workspace @tbm/game-runtime` (16) e combat-engine.
- **Simulação de balanceamento**: `npm run sim:balance` — TTK, gold/h, XP/h,
  kills/level com time de referência por stage. Rodar após qualquer mudança de números.
