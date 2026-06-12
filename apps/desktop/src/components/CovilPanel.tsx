import { covilData, getPurchasableNodes, purchaseNode, type SaveSnapshot } from '@tbm/game-runtime';
import { formatNumber } from '../game/format';

interface Props {
  save: SaveSnapshot;
  onUpdate: (s: SaveSnapshot) => void;
  onToast?: (msg: string) => void;
}

interface CovilEffect {
  type: string;
  value?: number;
  stat?: string;
  chestType?: string;
  cooldownSec?: number;
}

const pct = (v?: number) => `${Math.round((v ?? 0) * 1000) / 10}%`;

/** Descrição amigável do efeito de um nó do Covil. */
function effectLabel(effect: CovilEffect): string {
  switch (effect.type) {
    case 'stat_all':
      return `+${pct(effect.value)} stats do time`;
    case 'attack':
      return `+${pct(effect.value)} ataque`;
    case 'armor':
      return `+${pct(effect.value)} armadura`;
    case 'speed':
      return `+${pct(effect.value)} velocidade`;
    case 'gold_per_kill':
      return `+${pct(effect.value)} gold por kill`;
    case 'gold_boss':
      return `+${pct(effect.value)} gold de boss`;
    case 'recycle_gold_bonus':
      return `+${pct(effect.value)} gold de reciclagem`;
    case 'recycle_xp_bonus':
      return `+${pct(effect.value)} XP de reciclagem`;
    case 'monster_xp':
      return `+${pct(effect.value)} XP dos monstros`;
    case 'chest_drop_chance':
      return `+${pct(effect.value)} chance de baú`;
    case 'chest_stack':
      return `+${pct(effect.value)} slots de baú`;
    case 'stash_page':
      return `+${pct(effect.value)} inventário`;
    case 'offline_reward_percent':
      return `+${pct(effect.value)} recompensa offline (${effect.stat === 'gold' ? 'gold' : 'XP'})`;
    case 'formation_slot':
      return `Slot de formação ${effect.value}`;
    case 'active_skill_slot':
      return `${effect.value} slots de skill ativa`;
    case 'auto_open_chest':
      return `Abre baú ${effect.chestType === 'boss' ? 'de boss' : 'comum'} a cada ${Math.round((effect.cooldownSec ?? 0) / 60)}min`;
    case 'unlock_branch':
      return 'Desbloqueia novo ramo';
    default:
      return effect.type;
  }
}

const BRANCH_NAMES: Record<string, string> = {
  growth: 'Crescimento',
  gold: 'Ouro',
  chest: 'Baús',
  xp: 'Experiência',
  combat: 'Combate',
  stash: 'Arsenal',
  command: 'Comando',
  war: 'Guerra',
  awakening: 'Despertar',
};

function nodeName(nodeId: string): string {
  const m = nodeId.match(/^covil_([a-z]+)_(?:slot)?(\d+)$/);
  if (!m) return nodeId.replace(/^covil_/, '').replace(/_/g, ' ');
  const [, branch, num] = m;
  return `${BRANCH_NAMES[branch ?? ''] ?? branch} ${num}`;
}

export function CovilPanel({ save, onUpdate, onToast }: Props) {
  const nodes = getPurchasableNodes(save, 5);
  return (
    <div className="panel-list scroll">
      <p className="panel-hint">
        Runas: {save.covilRunesUnlocked.length}/197 · 🪙 {formatNumber(save.currencies.gold)}
      </p>
      {nodes.length === 0 && <p className="panel-hint">Árvore completa!</p>}
      {nodes.map((n) => {
        const meta = covilData.nodes.find((x) => x.nodeId === n.nodeId);
        return (
          <button
            key={n.nodeId}
            type="button"
            className="panel-btn"
            disabled={save.currencies.gold < n.goldCost}
            onClick={() => {
              const r = purchaseNode(save, n.nodeId);
              if ('error' in r) onToast?.('Gold insuficiente');
              else {
                onUpdate(r);
                onToast?.(`${nodeName(n.nodeId)} comprado!`);
              }
            }}
          >
            <strong>{nodeName(n.nodeId)}</strong> — {formatNumber(n.goldCost)}g
            <br />
            <span className="panel-hint">{meta ? effectLabel(meta.effect as CovilEffect) : ''}</span>
          </button>
        );
      })}
    </div>
  );
}
