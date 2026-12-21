import { useEffect, useState } from 'preact/hooks';
import { Portrait } from '../components/Portrait';
import { character } from '../data/characters';
import { tableSkin } from '../data/skins';
import type { Line } from '../data/story';
import { sfx } from '../audio';

/** Visual-novel style dialogue: tap to advance. */
export function Dialogue({ lines, table, heading, scene, card, onDone, onSkip }: { lines: Line[]; table: string; heading: string; scene?: string; card?: { zh: string; title: string; num: number }; onDone: () => void; onSkip?: () => void }) {
  const [i, setI] = useState(0);
  const [showCard, setShowCard] = useState(!!card);
  useEffect(() => {
    if (!showCard) return;
    const t = setTimeout(() => setShowCard(false), 2600);
    return () => clearTimeout(t);
  }, [showCard]);
  const [shown, setShown] = useState(0);
  const line = lines[i];
  const full = line?.text ?? '';

  useEffect(() => {
    setShown(0);
  }, [i]);

  useEffect(() => {
    if (shown >= full.length) return;
    const t = setTimeout(() => setShown((n) => Math.min(full.length, n + 2)), 16);
    return () => clearTimeout(t);
  }, [shown, full]);

  const advance = () => {
    if (showCard) {
      setShowCard(false);
      return;
    }
    if (shown < full.length) {
      setShown(full.length);
      return;
    }
    sfx('tick');
    if (i + 1 >= lines.length) onDone();
    else setI(i + 1);
  };

  if (!line) return null;
  const c = character(line.who);
  const isNarr = line.who === 'narrator';
  const left = line.who === 'wukong' || line.who === 'tang' || line.who === 'bajie' || line.who === 'wujing';
  const bg = scene ? `url(art/scenes/${scene}.webp) center/cover` : tableSkin(table).felt;
  return (
    <div class="screen dialogue" onClick={advance}>
      <div class="dlg-scene" style={{ background: bg }} />
      <div class="dlg-shade" />
      {!showCard && <div class="dlg-heading">{heading}</div>}
      {onSkip && (
        <button class="btn ghost skip" onClick={(e) => { e.stopPropagation(); onSkip(); }}>Skip ›</button>
      )}
      {!isNarr && !showCard && (c.img ? (
        <div class={`dlg-bust ${left ? 'left' : 'right'}`} key={line.who}>
          <img src={`art/chars/${c.img}.webp`} alt={c.name} draggable={false} />
        </div>
      ) : (
        <div class={`dlg-portrait ${left ? 'left' : 'right'}`} key={line.who}>
          <Portrait id={line.who} size={130} />
        </div>
      ))}
      {showCard && card ? (
        <div class="dlg-card">
          <div class="dlg-card-num">Chapter {card.num}</div>
          <div class="dlg-card-zh">{card.zh}</div>
          <div class="dlg-card-title">{card.title}</div>
        </div>
      ) : (
        <div class={`dlg-box${isNarr ? ' narr' : ''}${left ? ' from-left' : ''}`} key={i}>
          {!isNarr && (
            <div class="dlg-name">
              {c.name} <small>{c.title}</small>
            </div>
          )}
          <div class="dlg-text">{full.slice(0, shown)}</div>
          <div class="dlg-next">{i + 1}/{lines.length} ▸</div>
        </div>
      )}
    </div>
  );
}
