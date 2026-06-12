# Tech Context — Task Bar Monsters

## Stack

| Camada | Tecnologia |
|--------|------------|
| Desktop shell | Tauri 2 (Rust) — janela 440×280 borderless/transparente, always-on-top; comandos `dock_to_taskbar` e `set_window_size` |
| Frontend | React 18 + Vite 6 + TypeScript (sem framework de estado; hooks próprios) |
| Lógica de jogo | TypeScript puro (`combat-engine`, `game-runtime`) — ESM, build `tsc` |
| Dados | JSON em `packages/game-data/data/` + geradores `.mjs` |
| API local | Express (services/api) — opcional, localhost:3888 |
| Testes | `node --test` (runtime e engine) |

## Setup de desenvolvimento

```bash
npm install                 # raiz (workspaces)
npm run generate:data       # regenera stages/covil/xp
npm run dev:play            # API + Tauri dev juntos
```

Requisitos: Node 20+, Rust stable (para Tauri).

## Comandos úteis

| Comando | O que faz |
|---------|-----------|
| `npm run build:runtime` | tsc do game-runtime |
| `npm run test:runtime` | testes do runtime |
| `npm run sim:balance` | simulação de balanceamento (TTK, gold/h, kills/level) |
| `npm run build --workspace @tbm/desktop` | vite build (checagem rápida da UI) |
| `npm run generate:xp/-:covil/-:stages -w @tbm/game-data` | regerar dados |

## Restrições e gotchas

- `import.meta.env` gera erro de TS no editor em `useGameStore.ts` — falso positivo;
  o build do Vite resolve. Não "corrigir".
- O runtime usa extensão `.js` nos imports (ESM); o desktop importa `@tbm/game-runtime`
  pelo build em `dist/`. **Rodar `npm run build:runtime` após mudar o runtime**, senão
  o Vite usa o build antigo.
- Janela borderless: fundo transparente fora do `.app`; arrastar via `startDragging()` em qualquer área não-interativa; botão ✕ fecha a janela.
- Escala da UI: prefs em `localStorage` (`tbm.ui.prefs`), 90–150%; janela acompanha via `zoom` CSS + `set_window_size`.
- Tipografia mínima 10px, painéis com `.panel-scroll` (flex + overflow).
- Save em `localStorage` (chave própria) + API opcional; se a API falhar no boot,
  carregar o save local antes de criar um novo (proteção contra perda de dados).
- `git` repo: sim. Não commitar sem pedido explícito.
