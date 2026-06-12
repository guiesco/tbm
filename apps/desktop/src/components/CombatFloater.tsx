import type { CombatFloatingText } from '@tbm/game-runtime';

interface Props {
  floater: CombatFloatingText;
}

export function CombatFloater({ floater }: Props) {
  const opacity = Math.min(1, floater.ttlMs / 400);
  return (
    <span
      className={`combat-floater kind-${floater.kind}`}
      style={{
        left: `${floater.x}%`,
        top: `${floater.y}%`,
        opacity,
      }}
    >
      {floater.text}
    </span>
  );
}
