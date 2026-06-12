import type { CombatSessionView } from '@tbm/game-runtime';
import { AttackVfxLayer } from './AttackVfxLayer';
import { CombatFloater } from './CombatFloater';
import { CombatUnitNode } from './CombatUnitNode';

interface Props {
  view: CombatSessionView | null;
}

export function CombatArena({ view }: Props) {
  const units = view?.units ?? [];
  const floaters = view?.floaters ?? [];
  const vfx = view?.vfx ?? [];

  return (
    <div className="combat-arena">
      <div className="combat-arena-lane" />
      <div className="combat-arena-units">
        {units.map((u) => (
          <CombatUnitNode key={u.id} unit={u} />
        ))}
      </div>
      <AttackVfxLayer vfx={vfx} />
      <div className="combat-arena-floaters">
        {floaters.map((f) => (
          <CombatFloater key={f.id} floater={f} />
        ))}
      </div>
    </div>
  );
}
