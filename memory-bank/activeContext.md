# Active Context — Task Bar Monsters

_Atualizado: junho/2026, ao fim da "Revisão Completa" (7 fases)._

## Estado atual

A revisão completa do jogo acabou de ser concluída. Todos os sistemas descritos no
GDD §16 como "Implementado" estão funcionais e testados:

- Balanceamento consolidado em `balance-config.json` + simulador (`sim:balance`).
- Curva de XP nova (kills-based, ~144M total), Covil rebalanceado (slot 3 = 40k),
  gear escala com level/raridade, fusão usa stats dos inputs.
- Covil: todos os 17 tipos de efeito aplicados; offline progress (cap 8h, 25% eficiência).
- Lab completo: 8 funções (recycle, fusion, incubate, mark, cleanse, offering,
  rune_grave, seal) com consumo de materiais.
- Bosses com fases por HP (`boss-scripts.json`), mobs de acts 2–3 com skills.
- Ascensão (prestígio) pós `3-10-torment`: +10% stats/recompensas por Marca;
  derrota tem cooldown de 5s.
- Polish visual: CSS variables Tokyo Night, juice de combate (crit, hit flash,
  morte, projétil animado, banners, loot floaters, aura de boss), painéis com
  cores de raridade, toasts (zero `alert()`), nomes amigáveis, números pt-BR.
- Docs corrigidos e novos: `balance-curves.md`, `endgame-prestige.md`, matriz
  doc↔implementação no GDD §16.

## Decisões ativas

- **Sem sprites por enquanto** — unidades são formas CSS; decisão consciente do dono.
- Raridades: **7 tiers** (common→celestial), não 10 como docs antigos diziam.
- Incubação = contrato→monstro nível 5 (não craft de gear como o TBH).
- Marca/Runa = bônus direto no gear (não sockets com materiais removíveis).
- Ascensão sem cap de marcas; revisitar se a simulação mostrar inflação.

## Próximos passos prováveis

1. Smoke test manual com `npm run dev:play` (validação visual do juice).
2. Sprites pixel art 32×32 (substituir formas CSS — hook pronto em `CombatUnitNode`).
3. Steam de verdade: `steam-bridge` + itemdef-generator (hoje simulado).
4. Familiares (§10 do GDD) e skill tree por monstro — planejados, não começados.
5. Possível farm infinito/endless pós-Ascensão (ver `endgame-prestige.md` §5).
