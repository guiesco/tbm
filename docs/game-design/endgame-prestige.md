# Endgame e Prestígio — Ascensão

Design do loop pós-campanha. Implementação:
[`packages/game-runtime/src/ascension.ts`](../../packages/game-runtime/src/ascension.ts).

---

## 1. Problema que o sistema resolve

Sem prestígio, o jogo termina ao limpar `3-10-torment`: não há mais sinks de tempo
significativos e o farm perde propósito. A Ascensão converte o "fim" em um loop:
cada volta é mais rápida que a anterior e alimenta as metas permanentes (Covil, Lab,
coleção de contratos, Market).

---

## 2. Regras da Ascensão

**Gate**: limpar o stage `3-10-torment` (constante `ASCENSION_GATE_STAGE`).

Ao ascender, o jogador ganha **+1 Marca de Ascensão** (permanente) e:

| Reseta | Mantém |
|--------|--------|
| Stages limpos e dificuldades (volta a `1-1-normal`, só Normal) | Árvore do Covil completa |
| Nível e XP de todos os monstros (→ nível 1) | Lab level e funções desbloqueadas |
| Modo idle (volta a `repeat`) | Inventário: gear, materiais, contratos |
| | Gold acumulado |
| | Espécies desbloqueadas e formação |
| | Marcas de Ascensão anteriores |

### Efeito de cada Marca

Configurado em `balance-config.json`:

- `ascensionStatBonusPerMark = 0.10` → **+10% em todos os stats** do time, por marca.
- `ascensionRewardBonusPerMark = 0.10` → **+10% de gold e XP** de kills, por marca.

Os bônus são multiplicativos com Covil/gear/raridade e **aditivos entre marcas**
(2 marcas = +20%). Sem cap de marcas por enquanto — o tempo de re-clear é o limitador
natural (cada volta exige re-nivelar 1→~80+ para encarar Torment de novo).

---

## 3. Loop esperado por volta

```mermaid
flowchart LR
  Clear[Limpar 3-10-torment] --> Asc[Ascensão +1 Marca]
  Asc --> Releveling[Re-level rápido Act 1-2<br/>com Covil/gear completos]
  Releveling --> Farm[Farm Hell/Torment<br/>gold, Immortal+, materiais]
  Farm --> Meta[Covil restante, Lab 30+,<br/>fusões, Market]
  Meta --> Clear
```

- **1ª volta** (sem marcas): campanha completa, ~maior parte do tempo de jogo.
- **Voltas seguintes**: o early game vira "vitória rápida" — com Covil + gear mantidos
  e +10%/marca, Act 1–2 caem em fração do tempo original; o desafio real continua
  sendo o Torment do Act 3.

## 4. Consequência de derrota

Para que walls fiquem visíveis (em vez de o time ressuscitar de graça em loop):

- Derrota → fase `defeat` com **cooldown de 5 s** antes do respawn da onda.
- Sem perda de gold/XP/itens — punição é só de tempo, adequada a um idle.

---

## 5. Extensões futuras (não implementadas)

Ideias compatíveis com o design atual, em ordem de prioridade:

1. **Moeda de prestígio gastável** — além do bônus passivo, marcas poderiam comprar
   perks únicos (ex.: começar a volta com Nightmare aberto).
2. **Farm infinito com scaling** — stage `endless` pós-gate com ondas que escalam
   indefinidamente e leaderboard local.
3. **Desafios de volta** — modificadores opcionais (ex.: sem gear) por recompensa extra.
4. **Cap suave de marcas** — retornos decrescentes após N marcas, se a simulação
   mostrar inflação de poder.
