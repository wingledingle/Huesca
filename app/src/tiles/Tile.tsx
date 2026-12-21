import type { Tile as T } from '@pm/engine';
import { tileSkin } from '../data/skins';
import { getProfile } from '../store';
import { faceUrl } from './faces';

export type TileSize = 'hand' | 'meld' | 'pond' | 'mini' | 'big';

interface Props {
  tile?: T | null;
  k?: string;
  size: TileSize;
  back?: boolean;
  selected?: boolean;
  drawn?: boolean;
  glow?: boolean;
  dim?: boolean;
  fresh?: boolean;
  sideways?: boolean;
  onClick?: () => void;
  skinId?: string;
  /** Bohr aid: unseen copies of this tile */
  count?: number;
  /** Bohr aid: dangerous to discard */
  danger?: boolean;
}

export function Tile(p: Props) {
  const prof = getProfile();
  const skin = tileSkin(p.skinId ?? prof.tileSkin);
  const k = p.k ?? p.tile?.k ?? 'back';
  const isBack = p.back || k === 'back';
  const cls = [
    'tile', `t-${p.size}`,
    isBack ? 'is-back' : '',
    p.selected ? 'is-sel' : '',
    p.drawn ? 'is-drawn' : '',
    p.glow ? 'is-glow' : '',
    p.dim ? 'is-dim' : '',
    p.fresh ? 'is-fresh' : '',
    p.sideways ? 'is-side' : '',
    p.onClick ? 'is-btn' : '',
    skin.art && !isBack ? 'is-art' : '',
    p.danger ? 'is-danger' : '',
  ].join(' ');
  return (
    <div class={cls} onClick={p.onClick} data-k={k}>
      {!isBack && <img src={faceUrl(k, skin, prof.settings.hints)} alt={k} draggable={false} />}
      {p.count !== undefined && <span class={`tile-count c${p.count}`}>{p.count}</span>}
    </div>
  );
}
