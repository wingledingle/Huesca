import { useState } from 'preact/hooks';
import { VARIANT_LIST } from '@pm/engine';
import { Glossary } from '../components/Glossary';
import { TopBar } from '../components/TopBar';
import { Tile } from '../tiles/Tile';

/** Short overview of the game plus the full glossary. */
export function HowTo({ onBack, initialTab = 'basics' }: { onBack: () => void; initialTab?: 'basics' | 'glossary' }) {
  const [tab, setTab] = useState(initialTab);
  return (
    <div class="screen howto">
      <TopBar title="Guide" zh="指南" onBack={onBack} />
      <div class="tabs">
        <button class={tab === 'basics' ? 'on' : ''} onClick={() => setTab('basics')}>The basics</button>
        <button class={tab === 'glossary' ? 'on' : ''} onClick={() => setTab('glossary')}>Glossary</button>
      </div>
      <div class="howto-body scroll">
        {tab === 'glossary' ? (
          <Glossary />
        ) : (
          <>
            <section class="panel">
              <h3>1. The goal</h3>
              <p>Be first to complete a hand of <b>four sets and a pair</b>. A set is three in a row in one suit (a chow) or three of a kind (a pung).</p>
              <div class="ex">
                <div class="tiles">{(['m1', 'm2', 'm3'] as const).map((k) => <Tile k={k} size="meld" />)}</div>
                <div class="tiles">{(['p4', 'p4', 'p4'] as const).map((k) => <Tile k={k} size="meld" />)}</div>
                <div class="tiles">{(['s6', 's7', 's8'] as const).map((k) => <Tile k={k} size="meld" />)}</div>
                <div class="tiles">{(['we', 'we', 'we'] as const).map((k) => <Tile k={k} size="meld" />)}</div>
                <div class="tiles">{(['dr', 'dr'] as const).map((k) => <Tile k={k} size="meld" />)}</div>
              </div>
            </section>
            <section class="panel">
              <h3>2. A turn</h3>
              <p>You draw one tile, then discard one. Tap a tile to lift it, tap it again to throw it. You always hold 13 tiles between turns (16 in Taiwanese).</p>
            </section>
            <section class="panel">
              <h3>3. Taking discards</h3>
              <p>When someone else's discard would finish a set for you, buttons appear. <b>Pung</b> takes it from anyone if you hold a pair of it. <b>Chow</b> takes it only from the player on your left to finish a run. <b>Kong</b> makes four of a kind. <b>Mahjong / Ron</b> takes it to win. Claimed sets are laid face up.</p>
            </section>
            <section class="panel">
              <h3>4. Winning and scoring</h3>
              <p>When one tile would finish your hand you are <b>ready</b>, and the game shows your waits. Win with a discard and the discarder usually pays; win by drawing it yourself and everyone pays. Your hand is scored by its patterns: flushes, pungs of dragons or winds, a hand with no claimed sets and so on. The result screen lists each one.</p>
            </section>
            <section class="panel">
              <h3>5. Playing well</h3>
              <p>Throw away tiles that connect to nothing first (lone honors, then 1s and 9s). Keep the discards that leave the most <b>live</b> tiles able to help you: tiles nobody has thrown yet. When someone looks ready, switch to tiles they have already discarded. Bohr mode trains exactly this.</p>
            </section>
            <section class="panel">
              <h3>The four variants</h3>
              <div class="variant-cards">
                {VARIANT_LIST.map((d) => (
                  <div class="variant-card">
                    <div><span class="zh">{d.zh}</span> <b>{d.name}</b></div>
                    <ul>{d.summary.map((x) => <li>{x}</li>)}</ul>
                  </div>
                ))}
              </div>
            </section>
            <p class="dim small center">Every term is explained in the Glossary tab.</p>
          </>
        )}
      </div>
    </div>
  );
}
