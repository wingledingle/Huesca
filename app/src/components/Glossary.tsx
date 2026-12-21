import { useMemo, useState } from 'preact/hooks';
import { GLOSSARY, GROUPS, Term } from '../data/glossary';
import { Tile } from '../tiles/Tile';

/** Searchable list of every term. `focus` opens one entry. */
export function Glossary({ focus, compact }: { focus?: string; compact?: boolean }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(focus ?? null);
  const [group, setGroup] = useState<Term['group'] | 'All'>(focus ? 'All' : 'All');
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return GLOSSARY.filter(
      (t) =>
        (group === 'All' || t.group === group) &&
        (!n || t.term.toLowerCase().includes(n) || t.short.toLowerCase().includes(n) || (t.zh ?? '').includes(n)),
    );
  }, [q, group]);
  return (
    <div class={`glossary${compact ? ' compact' : ''}`}>
      <div class="gl-controls">
        <input class="input" placeholder="Search terms…" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        <div class="gl-groups">
          {(['All', ...GROUPS] as const).map((g) => (
            <button class={`chip${group === g ? ' on' : ''}`} onClick={() => setGroup(g)}>{g}</button>
          ))}
        </div>
      </div>
      <div class="gl-list">
        {list.map((t) => (
          <div class={`gl-item${open === t.id ? ' open' : ''}`} key={t.id} ref={(el) => { if (el && focus === t.id && open === t.id) el.scrollIntoView({ block: 'nearest' }); }}>
            <button class="gl-head" onClick={() => setOpen(open === t.id ? null : t.id)}>
              <b>{t.term}</b>
              {t.zh && <span class="zh">{t.zh}</span>}
              <span class="gl-short">{t.short}</span>
            </button>
            {open === t.id && (
              <div class="gl-body">
                <p>{t.long}</p>
                {t.tiles && (
                  <div class="gl-tiles">
                    {t.tiles.map((k, i) => <Tile key={i} k={k} size="meld" />)}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {list.length === 0 && <p class="dim">No matching terms.</p>}
      </div>
    </div>
  );
}
