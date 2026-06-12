# Combat Engine Specification

Alinhado à [TBH Mechanics Wiki](https://www.taskbarhero.wiki/mechanics). Implementação: `packages/combat-engine/`.

---

## 1. Stat stacking

```
finalStat = (base + Σ flat) × (1 + Σ additive) × Π (1 + each multiplicative)
```

### Modifier sources (ordem de agregação)

1. `base` — species + level table  
2. `item` — gear + sockets  
3. `attribute` — trait rolls permanentes  
4. `passive` — skills passivas  
5. `covil` — Árvore do Covil (account)  
6. `status` — debuffs/buffs temporários  
7. `buff` — skills aura/buff  
8. `environment` — dificuldade stage, torment penalty  

### modType

- `flat` — soma direta na base  
- `additive` — somadas, aplicadas uma vez: `(1 + Σ)`  
- `multiplicative` — cada uma: `× (1 + v)` composto  

---

## 2. Outgoing damage

```
raw = attackDamage × deliveryMultiplier × elementMultiplier
if random() < critChance:
  raw *= critDamage
```

`deliveryMultiplier` from stats: `increaseMeleeDamage`, `increaseProjectileDamage`, `increaseAoeDamage`, `increaseSummonDamage`.

`DPS_estimate = attackSpeed × attackDamage × (1 + critChance × (critDamage - 1))`

Crit chance: sem hard cap no engine (pode exceder 100%).

---

## 3. Incoming damage pipeline

Ordem fixa por hit:

1. **Dodge** (physical) / **Elemental dodge** — chance 0 damage  
2. **Block** / **Elemental block** — metade do dano  
3. **Resistance** (por elemento) — `damage × (1 - effRes/100)`; se effRes < 0: `damage × (1 + |effRes|/100)`  
4. **Armor** (só físico):

```
threshold = 14 × stageLevel + 12
reduction = armor² / (armor² + threshold × (armor + 0.4 × damage))
reduction = min(reduction, 0.75)
damage *= (1 - reduction)
```

5. **Damage reduction** — `× (1 - dr)`  
6. **Damage absorption** — `- flat`  
7. **Floor** — mínimo 1  

`effRes = elementResist + allElementalResist`, capped by `maxXResistance` se equipado.

---

## 4. Skills

| type | Comportamento |
|------|----------------|
| `aura` | Ativo imediato ao equipar skill slot |
| `base_attack` | Intervalo = f(attackSpeed) |
| `cooldown` | CD reduzido por castSpeed |
| `trap` | Planta entidade com TTL |
| `summon` | Spawner com HP scale |
| `passive` | Sempre em `passive` source layer |

Passivas com modificadores de stat declaram `auraMods` em `skills.json`
(fonte única; lidas via `getAuraMods(skillId)` — sem duplicação no runtime).
O número de skills ativas em combate é limitado pelos slots do Covil
(`active_skill_slot`, 1 base + nós).

---

## 5. Combat tick

- Simulação fixa: **20 ticks/s**  
- Turn-free; posicionamento formação afeta aggro (front slot +50% aggro weight)  
- Resurreição: skill `revive_mycelium` — CD global party  

---

## 6. Tipos exportados (`packages/combat-engine`)

```typescript
interface CombatUnit { id, team, stats: StatBlock, skills, position }
interface StatBlock { values: Record<StatId, number> }
interface HitContext { attacker, defender, damage, element, delivery, stageLevel }
```

Funções públicas:

- `computeFinalStat(block, statId): number`  
- `resolveHit(ctx): number` — dano final  
- `tickCombat(state, deltaMs): CombatState`  
- `tickCombatRound(state, deltaMs): CombatState` — tick + eventos para a UI  
- `createUnit(...)` — factory de unidades  
- `estimateDps(unit): number`  
- `getAuraMods(skillId): SkillAuraMod[]` — modificadores de passivas  

Constante: `TICK_MS = 50` (20 ticks/s).

---

## 7. Status effects (6 base)

`poison`, `burn`, `freeze`, `stun`, `weakness`, `bleed` — tabela em `packages/game-data/data/status-effects.json`.

---

## 8. Testes

`packages/combat-engine/src/__tests__/`

- Armor 50% quando armor = threshold  
- Cap armor 75%  
- Resist 100 = immunity element  
- Negative resist amplifies  
- Stat stacking order snapshot  

---

## 9. Referência boss patterns

Bosses usam fases por % de HP definidas em `packages/game-data/data/boss-scripts.json`:
cada fase adiciona um conjunto de skills (slam, poças, spawn de adds via `summon`)
quando o HP do boss cai abaixo do limiar. A troca de fase é feita em runtime por
`applyBossPhases` (`packages/game-runtime/src/stage-runner.ts`); skills referenciam
`skills.json` (engine-compatível).
