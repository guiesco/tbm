# Task Bar Monsters

Idle hack-and-slash na barra de tarefas (Windows + macOS), inspirado em Task Bar Hero, com tema de monstros e economia Steam.

## Documentação

| Documento                   | Caminho                                                                    |
| --------------------------- | -------------------------------------------------------------------------- |
| GDD                         | [docs/game-design/gdd.md](docs/game-design/gdd.md)                         |
| Ninho Lab + Árvore do Covil | [docs/game-design/ninho-lab-covil.md](docs/game-design/ninho-lab-covil.md) |
| Curvas de balanceamento     | [docs/game-design/balance-curves.md](docs/game-design/balance-curves.md)   |
| Endgame / Prestígio         | [docs/game-design/endgame-prestige.md](docs/game-design/endgame-prestige.md) |
| Combate                     | [docs/combat/combat-engine-spec.md](docs/combat/combat-engine-spec.md)     |
| Economia / Mercado          | [docs/economy/market-rules.md](docs/economy/market-rules.md)               |
| Catálogo Steam              | [docs/steam/item-catalog.md](docs/steam/item-catalog.md)                   |
| API backend                 | [services/api/README.md](services/api/README.md)                           |

## Monorepo

```
task-bar-monsters/
  apps/desktop/           # Tauri 2 + React (POC taskbar)
  packages/
    combat-engine/        # Simulação de combate (TypeScript)
    game-data/            # Schemas + dados estáticos
    steam-bridge/         # Regras de inventário / mercado
  services/api/           # Auth Steam, save, mailbox
  tools/itemdef-generator/
  docs/
```

## Single-player

O jogo é **inteiramente single-player**: uma conta, combate automático contra ondas de inimigos. No motor de combate, `team: 'player'` significa **os seus monstros na formação** (até 3 slots), não outros jogadores humanos.

Não há WebSocket. O cliente usa `localStorage` para o progresso; a API local (`http://localhost:3888`) é só HTTP opcional para simular save/mailbox de contratos (futuro Steam), com polling simples na Mailbox (~10s). Se a API estiver offline, o jogo continua só com `localStorage`.

## Jogar localmente (sem Steam)

Requisitos: **Node 20+**, **Rust stable**.

```bash
npm install
npm run generate:data
npm run dev:play
```

Isso sobe a API em `http://localhost:3888` e o desktop Tauri. O progresso sincroniza entre `localStorage` e a API (auth dev `local-dev`).

### Loop jogável

1. Combate idle automático no stage ativo (bosses com fases, skills de mobs)
2. **Portal** — trocar stage desbloqueado; **Ascensão** após `3-10-torment`
3. **Formação** — slots de monstros / desbloquear espécies
4. **Covil** — comprar nós com gold (197 nós, todos os efeitos ativos)
5. **Lab** — reciclagem, fusão 9→1, incubação, forja (marca/limpeza/runa/selo), oferenda e fusão de monstros
6. **Inv** — equipar gear e abrir baús
7. **Trade Ship** → exportar contrato → **Mailbox** → claim monstro
8. Progresso **offline** (cap 8h) com relatório ao voltar

## Desenvolvimento

```bash
# Desktop POC
cd apps/desktop && npm install && npm run tauri dev

# API só
npm run api:dev

# Gerar itemdefs Steam (dry-run)
cd tools/itemdef-generator && npm install && npm run generate -- --dry-run
```

## Licença

Proprietário — projeto em design/implementação inicial.
