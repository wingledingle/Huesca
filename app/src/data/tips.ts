// First-time coaching notes. Each one shows once (until reset in Settings), talks about the
// tiles actually on the table, points at the thing it describes, and never stops play.
import { evaluateDiscards, threats, tileNameEn, type PlayerView, type TileKind } from '@pm/engine';

export interface TipOut {
  id: string;
  title: string;
  body: string;
  /** glossary entries linked from the note */
  terms: string[];
  /** CSS selector of the element to spotlight */
  target?: string;
}

export interface TipContext {
  v: PlayerView;
  waits: TileKind[];
  unseen: (k: TileKind) => number;
  firstView: boolean;
  /** an opponent just claimed: their seat */
  oppClaim: number | null;
  /** an opponent just declared riichi: their seat */
  oppRiichi: number | null;
  /** a Bohr grade flash is on screen */
  bohrFlash: boolean;
}

const n = (k: TileKind) => tileNameEn(k);
const list = (ks: string[]) => (ks.length <= 1 ? ks.join('') : `${ks.slice(0, -1).join(', ')} or ${ks[ks.length - 1]}`);
const SUIT: Record<string, string> = { m: 'Characters', p: 'Dots', s: 'Bamboo' };

/** All tips whose trigger is true right now, most urgent first. */
export function tipsNow(c: TipContext): TipOut[] {
  const { v } = c;
  const me = v.seats[v.you];
  const L = v.legal;
  const name = (s: number) => v.seats[s].name;
  const ld = v.lastDiscard;
  const out: TipOut[] = [];

  if (c.firstView) out.push(welcome(v));
  // --- decisions on screen right now
  if (L.ron || L.tsumo) {
    const k = L.tsumo ? me.hand?.find((t) => t.id === v.drawnTileId)?.k : ld?.tile.k;
    out.push({
      id: 'claim-win', title: 'That tile wins',
      body: L.tsumo
        ? `You drew ${k ? n(k) : 'your winning tile'} yourself. Press the gold button: a self-draw win is paid by all three players.`
        : `${ld ? name(ld.seat) : 'They'} threw ${k ? n(k) : 'your tile'}, and it completes your hand. Press the gold button before anyone else does. ${ld ? name(ld.seat) : 'The thrower'} pays.`,
      terms: ['win', 'selfdraw', 'ron'], target: '.act-win',
    });
  }
  if (L.kong && ld) {
    out.push({ id: 'claim-kong', title: 'All four copies', body: `You hold three ${n(ld.tile.k)} and ${name(ld.seat)} threw the fourth. Kong lays out all four as one set, and you draw a replacement tile.`, terms: ['kong'], target: '.act-kong' });
  } else if (L.selfKongs.length) {
    out.push({ id: 'claim-kong', title: 'All four copies', body: `You have all four ${n(L.selfKongs[0])}. Kong sets them out as one set, adds to your score, and you draw a replacement.`, terms: ['kong'], target: '.act-kong' });
  }
  if (L.pung && ld) {
    out.push({
      id: 'claim-pung', title: `Take the ${n(ld.tile.k)}?`,
      body: `${name(ld.seat)} threw ${n(ld.tile.k)} and you hold two. Pung takes it and makes a triple. Your hand gets closer, but the triple sits face-up and you lose the concealed-hand bonus. Pass if your pair is doing a better job.`,
      terms: ['pung', 'exposed'], target: '.act-pung',
    });
  }
  if (L.chows.length && ld) {
    out.push({
      id: 'claim-chow', title: `Take the ${n(ld.tile.k)}?`,
      body: `${name(ld.seat)} sits on your left, so you can grab their ${n(ld.tile.k)} to finish a run. Chows are cheap: they speed you up but score little.`,
      terms: ['chow', 'exposed'], target: '.act-chow',
    });
  }
  if (L.discard && L.riichi.length) {
    out.push({
      id: 'riichi-offer', title: 'You can declare Riichi',
      body: 'Your closed hand is one tile from winning. Riichi adds 1 han and maybe hidden dora, costs a 1,000 stick, and locks your hand. Press 立直, then throw a glowing tile.',
      terms: ['riichi', 'yaku'], target: '.act-riichi',
    });
  }
  if (c.oppRiichi !== null) {
    const s = v.seats[c.oppRiichi];
    const safe = [...new Set(s.discards.map((t) => t.k))].slice(-3).map(n);
    out.push({
      id: 'riichi-opp', title: `${s.name} declared Riichi`,
      body: `The sideways tile means ${s.name} is one tile from winning and can't change their hand. Anything already in their discards is 100% safe against them${safe.length ? `: ${list(safe)}` : ''}.`,
      terms: ['riichi', 'safe', 'suji'],
    });
  }
  if (c.oppClaim !== null) {
    const s = v.seats[c.oppClaim];
    const m = s.melds[s.melds.length - 1];
    const suits = new Set(s.melds.map((x) => x.tiles[0].k[0]).filter((x) => SUIT[x]));
    const one = [...suits][0];
    const read = suits.size === 1 && s.melds.length >= 2 ? `Every set is ${SUIT[one]}, so they're likely going for a flush. Hold your ${SUIT[one]}.` : 'Exposed sets show what they are building, so watch what they keep taking.';
    if (m) out.push({ id: 'opp-claim', title: `${s.name} took a tile`, body: `${s.name} made a ${m.type} of ${n(m.tiles[0].k)} out of a discard. ${read}`, terms: ['exposed', 'tells', 'flush'] });
  }
  if (me.furiten && c.waits.length) {
    const mine = c.waits.filter((k) => me.discards.some((t) => t.k === k));
    out.push({ id: 'furiten', title: 'Furiten', body: `${mine.length ? list(mine.map(n)) : 'One of your winning tiles'} is in your own discards, so you can't win on anyone's discard. Drawing it yourself still wins.`, terms: ['furiten'] });
  }
  if (c.waits.length && !me.furiten) {
    const left = c.waits.reduce((a, k) => a + c.unseen(k), 0);
    out.push({
      id: 'ready', title: 'One tile away',
      body: `You win on ${list(c.waits.map(n))}. ${left} copies are still unseen${left <= 2 ? ', which is thin. If a discard can switch you to a better wait, take it' : ''}.`,
      terms: ['tenpai', 'waits', 'live'], target: '.hint.waits',
    });
  }
  const th = threats(v);
  const hot = th.findIndex((t, i) => t >= 1.5 && v.seats[i].riichiTileId === null);
  if (L.discard && hot >= 0) {
    const s = v.seats[hot];
    const safe = [...new Set(s.discards.map((t) => t.k))].filter((k) => me.hand?.some((t) => t.k === k)).map(n);
    out.push({
      id: 'danger', title: `${s.name} is close`,
      body: `${s.name} has ${s.melds.length} sets showing and may be one tile away. If your discard wins for them, you pay for their whole hand. ${safe.length ? `Safe from your hand: ${list(safe)}. They already threw those.` : 'Tiles they already threw are the safest.'}`,
      terms: ['dealin', 'safe'],
    });
  }
  if (c.bohrFlash) {
    out.push({ id: 'bohr-intro', title: 'Bohr mode notes', body: "A ✓ means you threw the strongest tile. Otherwise a note shows the stronger tile and why. The small number on each of your tiles is how many copies you haven't seen yet: more copies, easier to draw. Play at your normal speed. The notes will fade as you improve.", terms: ['bohr', 'live'], target: '.bohr-fb' });
  }
  if (me.flowers.length) {
    const f = me.flowers[me.flowers.length - 1].k;
    out.push({ id: 'flower', title: 'Bonus tile', body: `${n(f)} is a bonus tile, not part of your hand. It was set aside and replaced. A flower that matches your seat adds a point when you win.`, terms: ['flowers'] });
  }

  // --- the first time something happens
  if (ld && ld.seat !== v.you && !L.pung && !L.chows.length && !L.ron) {
    out.push({
      id: 'layout', title: 'Reading the discards',
      body: `${name(ld.seat)} threw ${n(ld.tile.k)}. Discards stay in front of whoever threw them, so you can see what each player doesn't want. The centre shows how many tiles are left in the wall: ${v.wallCount}.`,
      terms: ['wall', 'discard'], target: '.compass',
    });
  }
  if (L.discard && me.hand) {
    const best = evaluateDiscards(v, { personality: 'balanced', skill: 3 }, { noise: false }).sort((a, b) => b.score - a.score)[0];
    const drawn = me.hand.find((t) => t.id === v.drawnTileId);
    if (best) out.push({
      id: 'your-turn', title: 'Your turn: throw one',
      body: `${drawn ? `You drew ${n(drawn.k)}. ` : ''}Throw the tile that connects to the fewest others. Right now that's ${n(best.k)}. Tap it to lift it, tap again to throw it.`,
      terms: ['shanten', 'honors'], target: `.hand .tile[data-k="${best.k}"]`,
    });
  }
  if (v.variant === 'sichuan' && v.wins.length > 0 && v.phase !== 'handOver') {
    out.push({ id: 'bloody', title: 'The hand goes on', body: `${name(v.wins[0].seat)} won, but in Sichuan the hand keeps going. They sit out, and the rest play on until three players have won or the wall is empty.`, terms: ['bloody'] });
  }
  if (v.phase === 'handOver' && v.result) {
    const w = v.result.wins[0];
    if (w) {
      const top = [...w.score.items].sort((a, b) => b.faan - a.faan)[0];
      out.push({
        id: 'result-win', title: 'How it scored',
        body: `${name(w.seat)} scored ${w.score.faan} ${w.score.unit ?? 'faan'}${top ? `, mostly from ${top.en} (${top.faan})` : ''}. ${w.from === null ? 'A self-draw, so all three paid.' : `${name(w.from)} threw the winning tile and paid.`}`,
        terms: ['faan', 'dealin'],
      });
    } else out.push({ id: 'result-draw', title: 'Nobody won', body: 'The wall ran out before anyone completed a hand.', terms: ['draw'] });
  }
  return out;
}

function welcome(v: PlayerView): TipOut {
  const sets = v.variant === 'taiwan' ? 5 : 4;
  const tiles = v.variant === 'taiwan' ? 16 : 13;
  const extra =
    v.variant === 'riichi' ? ' To win you also need a yaku (scoring pattern). The tile beside "Dora" at the top marks a bonus tile.'
    : v.variant === 'sichuan' ? " Only three suits here. First choose a suit to get rid of. You can't win while you still hold any of it."
    : v.rules.minFaan > 0 ? ` You need at least ${v.rules.minFaan} faan to win, for example a triple of dragons or of your seat wind.`
    : '';
  return {
    id: 'welcome', title: 'The goal',
    body: `Turn these ${tiles} tiles into ${sets} sets plus a pair. A set is a run (3-4-5 of one suit) or a triple (7-7-7). Each turn you draw one tile and throw one.${extra}`,
    terms: ['win', 'meld', 'pair'], target: '.hand',
  };
}
