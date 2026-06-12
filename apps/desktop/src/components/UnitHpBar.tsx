interface Props {
  pct: number;
  team: 'player' | 'enemy';
}

export function UnitHpBar({ pct, team }: Props) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div className={`unit-hp-wrap team-${team}`}>
      <div className="unit-hp-fill" style={{ width: `${w}%` }} />
    </div>
  );
}
