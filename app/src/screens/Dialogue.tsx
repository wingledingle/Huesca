import { useEffect, useState } from 'preact/hooks';
import { Portrait } from '../components/Portrait';
import { character } from '../data/characters';
import { tableSkin } from '../data/skins';
import type { Line } from '../data/story';
import { sfx } from '../audio';

/** Visual-novel style dialogue: tap to advance. */
export function Dialogue({ lines, table, heading, onDone, onSkip }: { lines: Line[]; table: string; heading: string; onDone: () => void; onSkip?: () => void }) {
  const [i, setI] = useState(0);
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
  return (
    <div class="screen dialogue" style={{ '--felt': tableSkin(table).felt } as Record<string, string>} onClick={advance}>
      <div class="clouds" />
      <div class="dlg-heading">{heading}</div>
      {onSkip && (
        <button class="btn ghost skip" onClick={(e) => { e.stopPropagation(); onSkip(); }}>Skip ›</button>
      )}
      {!isNarr && (
        <div class={`dlg-portrait ${left ? 'left' : 'right'}`} key={line.who}>
          <Portrait id={line.who} size={130} />
        </div>
      )}
      <div class={`dlg-box${isNarr ? ' narr' : ''}`}>
        {!isNarr && (
          <div class="dlg-name">
            {c.name} <small>{c.title}</small>
          </div>
        )}
        <div class="dlg-text">{full.slice(0, shown)}</div>
        <div class="dlg-next">{i + 1}/{lines.length} ▸</div>
      </div>
    </div>
  );
}
