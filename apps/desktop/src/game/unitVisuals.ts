/** Mapa visualId → futuro asset de sprite (placeholder por enquanto). */
export const UNIT_VISUALS: Record<string, { shape: 'circle' | 'square'; size: number }> = {
  bulwark: { shape: 'circle', size: 12 },
  sporeling: { shape: 'circle', size: 11 },
  emberling: { shape: 'circle', size: 11 },
  stingwing: { shape: 'circle', size: 10 },
  trapjaw: { shape: 'circle', size: 11 },
  ragehorn: { shape: 'circle', size: 12 },
  summon: { shape: 'circle', size: 8 },
};

export function unitShape(visualId: string, isBoss?: boolean) {
  const base = UNIT_VISUALS[visualId] ?? { shape: 'square' as const, size: 10 };
  return { ...base, size: isBoss ? 14 : base.size };
}

export const ELEMENT_COLORS: Record<string, string> = {
  physical: '#a9b1d6',
  fire: '#f7768e',
  cold: '#7dcfff',
  lightning: '#e0af68',
  chaos: '#bb9af7',
  nature: '#9ece6a',
};
