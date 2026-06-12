# Progress — Task Bar Monsters

_Atualizado: junho/2026 (pós "Revisão Completa")._

## O que funciona

| Sistema | Estado |
|---------|--------|
| Combate idle 20 ticks/s (stats, dano, skills, crit, dodge/block/resist/armor) | ✅ |
| 120 stages (3 acts × 10 × 4 dificuldades) com scaling gerado | ✅ |
| 6 espécies + skills; passivas via `auraMods` | ✅ |
| Bosses com fases por HP + skills de mobs acts 2–3 | ✅ |
| Árvore do Covil — 197 nós, todos os efeitos | ✅ |
| Lab — 8 funções com materiais | ✅ |
| Inventário, baús, gear (3 slots), formação | ✅ |
| Offline progress (cap 8h) + relatório | ✅ |
| Ascensão (prestígio) + cooldown de derrota | ✅ |
| Trade Ship/Mailbox com API local simulada | ✅ (sem Steam real) |
| UI: toasts, raridade colorida, barras XP/HP/onda, juice de combate | ✅ |
| Janela borderless/transparente + escala de interface (90–150%) | ✅ |
| Fechar janela, arrastar de qualquer área, always-on-top reforçado | ✅ |
| Testes: 16 runtime + engine; simulador de balanceamento | ✅ |

## O que falta construir

- **Steam real**: auth, inventory service, Market (hoje: API local fake).
- **Sprites e arte**: unidades são formas CSS; sem áudio.
- **Familiares** (GDD §10) — passivas por kills de arquétipos.
- **Skill points/árvore por monstro** (GDD §5) — hoje skills entram por nível.
- **Endless/farm infinito** pós-Ascensão (design em `endgame-prestige.md` §5).
- Zoom/pan visual da árvore do Covil (hoje: lista dos próximos compráveis).

## Problemas conhecidos

- `import.meta.env` marca erro de TS no editor (falso positivo do Vite).
- `validateContractExport` valida no cliente; a API local não re-valida (ok para
  modo simulado, obrigatório re-validar quando houver Steam).
- Simulador usa time de referência sintético — bom para tendências, não substitui
  playtest humano.

## Histórico de marcos

1. **POC inicial** — Tauri shell + combate básico + dados gerados.
2. **Sistemas core** — Covil, Lab (fusão/recycle), drops, save/sync.
3. **Revisão Completa (jun/2026)** — rebalanceamento data-driven (fix do bug
   corpse-kill que inflava drops), sistemas faltantes (Lab completo, offline,
   boss phases, Ascensão), polish visual e docs alinhados ao código.
