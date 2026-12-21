import { Peach } from '../components/Icon';
import { useState } from 'preact/hooks';
import { Portrait } from '../components/Portrait';
import { CHAPTERS } from '../data/story';
import { useProfile } from '../store';
import { Tile } from '../tiles/Tile';

export type Nav = 'story' | 'quick' | 'online' | 'wardrobe' | 'howto' | 'settings';

export function Home({ go }: { go: (n: Nav) => void }) {
  const p = useProfile();
  const done = p.storyDone.length;
  const [showStats, setShowStats] = useState(false);
  return (
    <div class="screen home">
      <div class="home-bg" />
      <img class="drift d1" src="art/ui/cloud.webp" alt="" />
      <img class="drift d2" src="art/ui/cloud.webp" alt="" />
      <img class="drift d3" src="art/ui/cloud.webp" alt="" />
      <div class="home-left">
        <div class="logo">
          <div class="logo-zh">西遊麻將</div>
          <div class="logo-en banner-strip">Pilgrim's Mahjong</div>
          <div class="logo-sub">A Journey to the West in 144 tiles</div>
        </div>
        <div class="home-tiles">
          {['m1', 'p5', 's1', 'dr', 'dg', 'we'].map((k, i) => (
            <div class="float-tile" style={{ animationDelay: `${i * 0.35}s` }}>
              <Tile k={k} size="meld" />
            </div>
          ))}
        </div>
        <button class="profile-chip" onClick={() => setShowStats(!showStats)}>
          <Portrait id={p.avatar} size={40} />
          <div>
            <b>{p.name}</b>
            <small><Peach /> {p.peaches} · Story {done}/{CHAPTERS.length}</small>
          </div>
        </button>
        {showStats && (
          <div class="stats-pop">
            Matches {p.stats.played} · Won {p.stats.won} · Hands won {p.stats.handsWon} · Best hand {p.stats.bestFaan} faan
          </div>
        )}
      </div>
      <div class="home-menu">
        <button class="menu-btn hero" onClick={() => go('story')}>
          <span class="mzh">取經</span>
          <span><b>Journey West</b><small>Story · Chapter {Math.min(done + 1, CHAPTERS.length)} of {CHAPTERS.length}</small></span>
        </button>
        <button class="menu-btn" onClick={() => go('online')}>
          <span class="mzh">群英</span>
          <span><b>Play Online</b><small>Quick match · private rooms</small></span>
        </button>
        <button class="menu-btn" onClick={() => go('quick')}>
          <span class="mzh">對局</span>
          <span><b>Quick Play</b><small>You vs. three immortals</small></span>
        </button>
        <div class="menu-row">
          <button class="menu-btn small" onClick={() => go('wardrobe')}><span class="mzh">寶庫</span><b>Treasury</b></button>
          <button class="menu-btn small" onClick={() => go('howto')}><span class="mzh">指南</span><b>Guide &amp; Glossary</b></button>
          <button class="menu-btn small" onClick={() => go('settings')}><span class="mzh">設定</span><b>Settings</b></button>
        </div>
      </div>
    </div>
  );
}
