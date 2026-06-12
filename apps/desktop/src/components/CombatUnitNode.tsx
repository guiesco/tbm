import type { CombatUnitView } from '@tbm/game-runtime';
import { ELEMENT_COLORS, unitShape } from '../game/unitVisuals';
import { UnitHpBar } from './UnitHpBar';

interface Props {
  unit: CombatUnitView;
}

export function CombatUnitNode({ unit }: Props) {
  if (!unit.alive) return null;
  const { shape, size } = unitShape(unit.visualId, unit.isBoss);
  const color = ELEMENT_COLORS[unit.element] ?? '#c0caf5';
  const hpPct = unit.maxHp > 0 ? (unit.hp / unit.maxHp) * 100 : 0;

  const classes = [
    'unit-node',
    unit.isBoss ? 'is-boss' : '',
    unit.hit ? 'hit' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={{ left: `${unit.x}%`, top: `${unit.y}%` }}
      data-visual-id={unit.visualId}
      data-delivery={unit.delivery}
      title={`${unit.label} (${unit.delivery})`}
    >
      <UnitHpBar pct={hpPct} team={unit.team} />
      <div
        className={`unit-shape shape-${shape} team-${unit.team}`}
        style={{
          width: size,
          height: size,
          backgroundColor: color,
          borderColor: unit.team === 'player' ? '#9ece6a' : '#f7768e',
        }}
      />
      {/* TODO: <img src={`/assets/sprites/${unit.visualId}.png`} /> quando sprites existirem */}
    </div>
  );
}
