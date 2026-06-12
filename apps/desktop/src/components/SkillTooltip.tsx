import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { SkillUpgradeState } from '@tbm/game-runtime';
import { formatSkillTooltipLines } from '../game/format';

interface Props {
  skillId: string;
  upgradeState?: SkillUpgradeState;
  children: ReactNode;
}

export function SkillTooltip({ skillId, upgradeState, children }: Props) {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLSpanElement>(null);

  const show = () => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ top: rect.top - 4, left: Math.min(rect.left, window.innerWidth - 180) });
    setVisible(true);
  };

  const lines = formatSkillTooltipLines(skillId, upgradeState);

  return (
    <>
      <span
        ref={ref}
        className="gear-tooltip-trigger"
        onMouseEnter={show}
        onMouseLeave={() => setVisible(false)}
      >
        {children}
      </span>
      {visible &&
        createPortal(
          <div
            className="gear-tooltip skill-tooltip"
            style={{ top: pos.top, left: pos.left }}
          >
            {lines.map((line, i) => (
              <div key={i} className={i === 0 ? 'gear-tooltip-title' : undefined}>
                {line}
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
