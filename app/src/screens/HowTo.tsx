import { TopBar } from '../components/TopBar';
import { Tile } from '../tiles/Tile';

const FAAN: [string, string, string | number, string][] = [
  ['自摸', 'Self-Drawn', 1, 'Win with a tile you drew yourself.'],
  ['門前清', 'Concealed Hand', 1, 'No claimed (exposed) melds.'],
  ['無花', 'No Flowers', 1, 'You collected no flower or season tiles.'],
  ['正花 / 正季', 'Seat Flower / Season', 1, 'Each flower or season numbered for your seat (East=1 … North=4).'],
  ['平糊', 'All Chows', 1, 'Four chows and a non-scoring pair.'],
  ['中 發 白', 'Dragon Pung', 1, 'Per pung of a dragon.'],
  ['門風 / 圈風', 'Seat / Prevailing Wind', 1, 'Pung of your seat wind or of the round wind.'],
  ['海底撈月', 'Last Tile', 1, 'Win on the very last tile.'],
  ['槓上開花', 'Blossom on the Kong', 1, 'Win on the replacement tile after a kong.'],
  ['混么九', 'Mixed Terminals', 1, 'All pungs of 1s, 9s and honors.'],
  ['對對糊', 'All Pungs', 3, 'Four pungs/kongs and a pair.'],
  ['混一色', 'Mixed One Suit', 3, 'One suit plus honors.'],
  ['七對子', 'Seven Pairs', 4, 'Seven different pairs.'],
  ['小三元', 'Little Three Dragons', 5, 'Two dragon pungs + a dragon pair.'],
  ['小四喜', 'Little Four Winds', 6, 'Three wind pungs + a wind pair.'],
  ['清一色', 'Pure One Suit', 7, 'Every tile from a single suit.'],
  ['大三元', 'Great Three Dragons', 8, 'Pungs of all three dragons.'],
  ['十三么 · 大四喜 · 字一色 …', 'Limit Hands', 'Max', 'Thirteen Orphans, Great Four Winds, All Honors, All Terminals, Four Concealed Pungs, Four Kongs, Heavenly & Earthly hands.'],
];

export function HowTo({ onBack }: { onBack: () => void }) {
  return (
    <div class="screen howto">
      <TopBar title="How to Play" zh="規則" onBack={onBack} />
      <div class="howto-body scroll">
        <section class="panel">
          <h3>The goal</h3>
          <p>Be the first to complete a hand of <b>four sets and a pair</b> (14 tiles). Each turn you draw a tile, then discard one.</p>
          <div class="ex-row">
            <div class="ex"><div class="tiles"><Tile k="p3" size="meld" /><Tile k="p4" size="meld" /><Tile k="p5" size="meld" /></div><small>Chow 吃 — a run in one suit</small></div>
            <div class="ex"><div class="tiles"><Tile k="dr" size="meld" /><Tile k="dr" size="meld" /><Tile k="dr" size="meld" /></div><small>Pung 碰 — three of a kind</small></div>
            <div class="ex"><div class="tiles"><Tile k="we" size="meld" /><Tile k="we" size="meld" /><Tile k="we" size="meld" /><Tile k="we" size="meld" /></div><small>Kong 槓 — four of a kind (draw a bonus tile)</small></div>
            <div class="ex"><div class="tiles"><Tile k="s1" size="meld" /><Tile k="s1" size="meld" /></div><small>Pair 眼 — the eyes</small></div>
          </div>
        </section>
        <section class="panel">
          <h3>The tiles</h3>
          <div class="ex-row">
            <div class="ex"><div class="tiles">{[1, 5, 9].map((n) => <Tile k={`m${n}`} size="meld" />)}</div><small>Characters 萬 (1–9)</small></div>
            <div class="ex"><div class="tiles">{[1, 5, 9].map((n) => <Tile k={`p${n}`} size="meld" />)}</div><small>Dots 筒 (1–9)</small></div>
            <div class="ex"><div class="tiles">{[1, 5, 9].map((n) => <Tile k={`s${n}`} size="meld" />)}</div><small>Bamboo 索 (1–9) — the 1 is a Peach of Immortality</small></div>
            <div class="ex"><div class="tiles">{['we', 'ws', 'ww', 'wn'].map((k) => <Tile k={k} size="meld" />)}</div><small>Winds 東南西北</small></div>
            <div class="ex"><div class="tiles">{['dr', 'dg', 'dw'].map((k) => <Tile k={k} size="meld" />)}</div><small>Dragons 中發白</small></div>
            <div class="ex"><div class="tiles">{['f1', 'x1'].map((k) => <Tile k={k} size="meld" />)}</div><small>Flowers & Seasons: set aside, draw again</small></div>
          </div>
        </section>
        <section class="panel">
          <h3>Claiming discards</h3>
          <ul>
            <li><b>Pung / Kong</b> — anyone may claim a discard that completes three (or four) of a kind.</li>
            <li><b>Chow</b> — only the next player may claim a discard to complete a run.</li>
            <li><b>Mahjong (食糊)</b> — anyone may claim a discard that completes their hand. A win beats every other claim.</li>
            <li>Claimed sets are placed face-up; your hand is no longer concealed.</li>
          </ul>
        </section>
        <section class="panel">
          <h3>Scoring (faan 番)</h3>
          <p class="dim">Each table sets a minimum faan to win. Points paid double with each faan up to the limit. On a discard win, the discarder pays double; on a self-draw, everyone pays.</p>
          <table class="faan-table">
            <tbody>
              {FAAN.map(([zh, en, f, d]) => (
                <tr><td class="zh">{zh}</td><td><b>{en}</b><br /><small class="dim">{d}</small></td><td class="f">{f}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section class="panel">
          <h3>Controls</h3>
          <ul>
            <li>Tap a tile to lift it, tap it again to discard.</li>
            <li>When you can claim, glowing buttons appear above your hand. Tap <b>過 Pass</b> to let it go.</li>
            <li>When your hand is one tile from winning, the tiles you're waiting for appear above your hand.</li>
            <li>Lift a tile on your turn to see what you'd be waiting on if you discarded it.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
