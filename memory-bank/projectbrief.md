# Project Brief — Task Bar Monsters

## O que é

Idle hack-and-slash **single-player** que roda numa janela pequena (320×180) fixada na
barra de tarefas (Windows) ou canto inferior da tela (macOS). O jogador comanda até
**3 monstros** contra ondas de inimigos, farmando gold, XP, baús e itens — com economia
Steam Market planejada (genes-only export de contratos).

Inspiração direta: **Task Bar Hero (TBH)**.

## Requisitos core

1. Combate automático (idle) enquanto o jogador trabalha — 20 ticks/s.
2. Progressão em 3 camadas: conta (Covil/Lab), treino (nível/XP), genes (contratos).
3. Campanha: 3 acts × 10 stages × 4 dificuldades (Normal/Nightmare/Hell/Torment) = 120 stages.
4. Meta permanente: Árvore do Covil (197 nós, ~3,09M gold).
5. Endgame: Ascensão (prestígio) após limpar `3-10-torment`.
6. Offline progress com cap de 8h.
7. Economia Steam futura: só genes exportáveis; Covil/treino nunca vendáveis.

## Escopo atual

- Jogável localmente sem Steam (`npm run dev:play`).
- API local opcional (localhost:3888) simula save/mailbox; jogo funciona só com localStorage.
- Sem sprites (formas CSS), sem áudio, sem familiares — planejados.

## Fonte de verdade

- Design: `docs/game-design/gdd.md` (ver §16 para matriz doc↔implementação).
- Balanceamento: `docs/game-design/balance-curves.md` + `packages/game-data/data/balance-config.json`.
