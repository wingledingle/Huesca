import { Peach } from '../components/Icon';
import { useState } from 'preact/hooks';
import { sfx } from '../audio';
import { TopBar } from '../components/TopBar';
import { TABLE_SKINS, TILE_SKINS, TileSkin, TableSkin } from '../data/skins';
import { chapter } from '../data/story';
import { ownsTable, ownsTile, updateProfile, useProfile } from '../store';
import { Tile } from '../tiles/Tile';

export function Wardrobe({ onBack }: { onBack: () => void }) {
  const p = useProfile();
  const [tab, setTab] = useState<'tiles' | 'tables'>('tiles');
  const [msg, setMsg] = useState<string | null>(null);

  const buy = (kind: 'tile' | 'table', s: TileSkin | TableSkin) => {
    if (p.peaches < s.price) {
      setMsg(`You need ${s.price - p.peaches} more peaches. Win hands to earn them!`);
      return;
    }
    sfx('coin');
    updateProfile((x) =>
      kind === 'tile'
        ? { peaches: x.peaches - s.price, ownedTiles: [...x.ownedTiles, s.id], tileSkin: s.id }
        : { peaches: x.peaches - s.price, ownedTables: [...x.ownedTables, s.id], tableSkin: s.id },
    );
    setMsg(`${s.name} is yours!`);
  };

  const lockText = (s: TileSkin | TableSkin) => {
    if (s.chapter) {
      const c = chapter(s.chapter);
      return `Clear Chapter ${c?.num}: ${c?.title}`;
    }
    return null;
  };

  return (
    <div class="screen wardrobe">
      <TopBar title="Treasury" zh="寶庫" onBack={onBack} />
      <div class="tabs">
        <button class={tab === 'tiles' ? 'on' : ''} onClick={() => setTab('tiles')}>Tile Sets</button>
        <button class={tab === 'tables' ? 'on' : ''} onClick={() => setTab('tables')}>Tables</button>
      </div>
      <div class="skin-grid scroll">
        {tab === 'tiles' &&
          TILE_SKINS.map((s) => {
            const owned = ownsTile(p, s.id);
            const on = p.tileSkin === s.id;
            return (
              <div class={`skin-card${on ? ' on' : ''}${owned ? '' : ' locked'}`}>
                <div class="skin-preview" style={{ '--tile-face': s.face, '--tile-edge': s.edge, '--tile-back': s.back, '--tile-back-edge': s.backEdge, '--tile-border': s.border, '--tile-glow': s.glow ?? 'transparent' } as Record<string, string>}>
                  {['m8', 'p5', 's1', 'dr'].map((k) => <Tile k={k} size="meld" skinId={s.id} />)}
                  <Tile size="meld" back skinId={s.id} />
                </div>
                <div class="skin-meta">
                  <b><span class="zh">{s.zh}</span> {s.name}</b>
                  <small>{s.desc}</small>
                </div>
                {on ? <span class="tag gold">Equipped</span>
                  : owned ? <button class="btn small" onClick={() => updateProfile(() => ({ tileSkin: s.id }))}>Equip</button>
                  : lockText(s) ? <span class="tag">🔒 {lockText(s)}</span>
                  : <button class="btn small primary" onClick={() => buy('tile', s)}><Peach /> {s.price}</button>}
              </div>
            );
          })}
        {tab === 'tables' &&
          TABLE_SKINS.map((s) => {
            const owned = ownsTable(p, s.id);
            const on = p.tableSkin === s.id;
            return (
              <div class={`skin-card${on ? ' on' : ''}${owned ? '' : ' locked'}`}>
                <div class="table-preview" style={{ background: s.felt, borderColor: s.rim }}>
                  <span style={{ color: s.accent }}>{s.zh}</span>
                </div>
                <div class="skin-meta">
                  <b>{s.name}</b>
                  <small>{s.desc}</small>
                </div>
                {on ? <span class="tag gold">Equipped</span>
                  : owned ? <button class="btn small" onClick={() => updateProfile(() => ({ tableSkin: s.id }))}>Equip</button>
                  : lockText(s) ? <span class="tag">🔒 {lockText(s)}</span>
                  : <button class="btn small primary" onClick={() => buy('table', s)}><Peach /> {s.price}</button>}
              </div>
            );
          })}
      </div>
      {msg && <div class="toast" onClick={() => setMsg(null)}>{msg}</div>}
    </div>
  );
}
