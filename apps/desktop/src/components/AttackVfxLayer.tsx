import type { CombatVfx } from '@tbm/game-runtime';
import { ELEMENT_COLORS } from '../game/unitVisuals';

interface Props {
  vfx: CombatVfx[];
}

export function AttackVfxLayer({ vfx }: Props) {
  return (
    <>
      {vfx.map((v) => {
        const color = ELEMENT_COLORS[v.element] ?? '#e0af68';
        const opacity = Math.min(1, v.ttlMs / 200);
        if (v.kind === 'projectile') {
          // Dot que voa de from→to via CSS vars + keyframes (interpolação real).
          return (
            <div
              key={v.id}
              className="vfx-projectile-dot"
              style={
                {
                  '--fx': `${v.fromX}%`,
                  '--fy': `${v.fromY}%`,
                  '--tx': `${v.toX}%`,
                  '--ty': `${v.toY}%`,
                  backgroundColor: color,
                  boxShadow: `0 0 4px ${color}`,
                  opacity,
                } as React.CSSProperties
              }
            />
          );
        }
        if (v.kind === 'aoe') {
          return (
            <div
              key={v.id}
              className="vfx-aoe"
              style={{
                left: `${v.toX}%`,
                top: `${v.toY}%`,
                borderColor: color,
                opacity,
              }}
            />
          );
        }
        if (v.kind === 'death') {
          return (
            <div
              key={v.id}
              className="vfx-death"
              style={{
                left: `${v.toX}%`,
                top: `${v.toY}%`,
                backgroundColor: color,
              }}
            />
          );
        }
        return (
          <div
            key={v.id}
            className="vfx-melee"
            style={{
              left: `${v.toX}%`,
              top: `${v.toY}%`,
              backgroundColor: color,
              boxShadow: `0 0 6px ${color}`,
              opacity,
            }}
          />
        );
      })}
    </>
  );
}
