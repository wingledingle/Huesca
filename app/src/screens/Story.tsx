import { Peach } from '../components/Icon';
import { useEffect, useRef, useState } from 'preact/hooks';
import { asset } from '../asset';
import { Modal } from '../components/Modal';
import { Portrait } from '../components/Portrait';
import { TopBar } from '../components/TopBar';
import { character } from '../data/characters';
import { Chapter, CHAPTERS, goalText } from '../data/story';
import { useProfile } from '../store';

export function Story({ onBack, onPlay }: { onBack: () => void; onPlay: (c: Chapter) => void }) {
  const p = useProfile();
  const [pick, setPick] = useState<Chapter | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const nextIdx = CHAPTERS.findIndex((c) => !p.storyDone.includes(c.id));
  const unlocked = (i: number) => i === 0 || p.storyDone.includes(CHAPTERS[i - 1].id);

  useEffect(() => {
    const el = scroller.current?.querySelector('.ch-node.next') as HTMLElement | null;
    el?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, []);

  return (
    <div class="screen story">
      <TopBar title="The Road West" zh="西天取經" onBack={onBack} />
      <div class="road scroll-x" ref={scroller}>
        <div class="road-line" />
        {CHAPTERS.map((c, i) => {
          const done = p.storyDone.includes(c.id);
          const open = unlocked(i);
          const boss = c.opponents[1].id;
          return (
            <button
              class={`ch-node${done ? ' done' : ''}${open ? '' : ' locked'}${i === nextIdx ? ' next' : ''}`}
              style={{ marginTop: `${i % 2 ? 70 : 0}px`, '--felt': `url(${asset(`art/scenes/${c.id}.webp`)}) center/cover` } as Record<string, string>}
              onClick={() => open && setPick(c)}
            >
              <div class="ch-num">{c.num}</div>
              <Portrait id={boss} size={54} dim={!open} />
              <div class="ch-zh">{c.zh}</div>
              <div class="ch-title">{open ? c.title : '???'}</div>
              <div class="ch-place">{open ? c.place : 'Further West…'}</div>
              {done && <div class="ch-badge">✓</div>}
            </button>
          );
        })}
        <div class="road-end">
          <div class="big-zh">靈山</div>
          <small>Vulture Peak</small>
        </div>
      </div>

      {pick && (
        <Modal onClose={() => setPick(null)} wide>
          <div class="ch-detail">
            <div class="ch-detail-scene" style={{ backgroundImage: `url(art/scenes/${pick.id}.webp)` }} />
            <div class="ch-detail-head">
              <span class="big-zh">{pick.zh}</span>
              <div>
                <h2>Chapter {pick.num}: {pick.title}</h2>
                <p class="dim">{pick.place} · {pick.hands} hands{pick.minFaan ? ` · min ${pick.minFaan} faan` : ' · no minimum faan'}</p>
              </div>
            </div>
            <div class="opp-row">
              {pick.opponents.map((o) => {
                const c = character(o.id);
                return (
                  <div class="opp-card">
                    <Portrait id={o.id} size={48} />
                    <b>{c.name}</b>
                    <small>{c.title}</small>
                    <span class="tag">{STYLE[o.profile.personality]} · {'★'.repeat(o.profile.skill + 1)}</span>
                  </div>
                );
              })}
            </div>
            <div class="goal"><b>Goal:</b> {goalText(pick.goal)}</div>
            <div class="reward">
              Reward: <Peach /> {pick.reward}
              {pick.unlocks?.map((u) => <span class="tag gold">🔓 {u}</span>)}
            </div>
            <button class="btn primary" onClick={() => onPlay(pick)}>
              {p.storyDone.includes(pick.id) ? 'Replay chapter' : 'Begin'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

const STYLE: Record<string, string> = {
  balanced: 'Balanced', greedy: 'Greedy claimer', flush: 'Suit hoarder', defensive: 'Cautious', trickster: 'Trickster', honors: 'Honor hunter',
};
export { STYLE };
