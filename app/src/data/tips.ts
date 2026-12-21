// First-time tutorial popups. Each one shows once (until reset in Settings).
import type { PlayerView } from '@pm/engine';

export interface Tip {
  id: string;
  title: string;
  body: string;
  /** glossary entries linked from the popup */
  terms: string[];
}

export const TIPS: Record<string, Tip> = {
  welcome: {
    id: 'welcome', title: 'Your hand',
    body: 'The tiles along the bottom are yours. The goal is to build four sets (runs like 3-4-5 or triples like 7-7-7) plus one pair. Each turn you draw one tile, then discard one. Tap a tile to lift it, tap again to throw it.',
    terms: ['win', 'meld', 'pair', 'turn'],
  },
  layout: {
    id: 'layout', title: 'Reading the table',
    body: 'Discards go in the middle, in front of whoever threw them. The compass shows each seat\'s wind; the lit one is whose turn it is and the gold one is the dealer. The number in the centre is how many tiles are left in the wall.',
    terms: ['wall', 'dealer', 'winds', 'draw'],
  },
  minfaan: {
    id: 'minfaan', title: 'Minimum score',
    body: 'This table needs a minimum score to win (shown at the top). A complete hand with nothing special in it is not enough: aim for at least one scoring pattern, like a pung of dragons, a pung of your wind, a hand with no claimed sets, or winning by self-draw.',
    terms: ['minfaan', 'faan', 'exposed'],
  },
  'your-turn': {
    id: 'your-turn', title: 'Your turn',
    body: 'You just drew the tile set slightly apart on the right. Throw away whichever tile helps you least. Good first choices: lone honor tiles nobody else wants, then 1s and 9s that are not near your other tiles.',
    terms: ['turn', 'honors', 'terminals', 'shanten'],
  },
  'claim-pung': {
    id: 'claim-pung', title: 'You can Pung',
    body: 'You hold a pair of the tile just discarded. Pung takes it, lays the three face up, and you discard next. It speeds up your hand, but it shows the others what you hold and can cost concealed-hand bonuses. Pass to ignore it.',
    terms: ['pung', 'claim', 'exposed'],
  },
  'claim-chow': {
    id: 'claim-chow', title: 'You can Chow',
    body: 'The player on your left discarded a tile that finishes a run with two of yours. Chow takes it and exposes the run. Only the player just before you can be chowed from.',
    terms: ['chow', 'claim', 'exposed'],
  },
  'claim-kong': {
    id: 'claim-kong', title: 'You can Kong',
    body: 'You can make a set of all four copies. A kong counts as one set, so you draw an extra replacement tile, and it usually scores a little more.',
    terms: ['kong'],
  },
  'claim-win': {
    id: 'claim-win', title: 'You can win!',
    body: 'That tile completes your hand. Press the gold button to declare the win. If you drew it yourself it is a self-draw and everyone pays you.',
    terms: ['win', 'selfdraw', 'ron'],
  },
  flower: {
    id: 'flower', title: 'A bonus tile',
    body: 'Flowers and seasons are not part of your hand. They are set aside automatically and you draw a replacement. Your own seat\'s flower or season adds to your score.',
    terms: ['flowers'],
  },
  ready: {
    id: 'ready', title: 'You are ready',
    body: 'One more tile wins. The tiles shown under "Waiting on" are your waits. Count how many of them are still unseen: if most are already discarded, it can be worth changing your wait.',
    terms: ['tenpai', 'waits', 'live'],
  },
  'opp-claim': {
    id: 'opp-claim', title: 'Someone claimed a tile',
    body: 'Exposed sets tell you what a player is collecting. Several claims in one suit usually means a flush; pungs of honors mean big points. Avoid feeding them the tiles they want.',
    terms: ['exposed', 'tells', 'flush'],
  },
  'result-win': {
    id: 'result-win', title: 'How the win was scored',
    body: 'The list shows every scoring pattern in the winning hand and how much each was worth. The numbers along the bottom are how many points each player gained or paid.',
    terms: ['faan', 'selfdraw', 'ron', 'dealin'],
  },
  'result-draw': {
    id: 'result-draw', title: 'A draw',
    body: 'The wall ran out before anyone won. Nobody scores from a winning hand this time.',
    terms: ['draw', 'wall'],
  },
  danger: {
    id: 'danger', title: 'Someone is close',
    body: 'When a player looks ready, the tile you throw might be their winning tile and you would pay for their whole hand. Tiles they already discarded are safest, then honors that others have thrown.',
    terms: ['dealin', 'safe', 'suji'],
  },
  // ---- variants
  'v-riichi': {
    id: 'v-riichi', title: 'Japanese Riichi',
    body: 'You need at least one yaku (scoring pattern) to win, and dora alone do not count. The tile next to "Dora" at the top is the indicator: the tile after it is worth a bonus. Red fives are bonuses too. Everyone starts on 25,000 points.',
    terms: ['yaku', 'dora', 'han', 'riichi'],
  },
  'riichi-offer': {
    id: 'riichi-offer', title: 'You can declare Riichi',
    body: 'Your closed hand is ready. Riichi adds a han and gives you a shot at hidden dora, but costs a 1,000-point stick and locks your hand: you must throw every tile you draw unless it wins. Press 立直 and pick a glowing tile.',
    terms: ['riichi', 'yaku', 'ippatsu'],
  },
  'riichi-opp': {
    id: 'riichi-opp', title: 'An opponent declared Riichi',
    body: 'Their sideways tile means they are ready. From now on they cannot change their hand. Tiles in their discard pile are completely safe against them (furiten); suji of those tiles are fairly safe.',
    terms: ['riichi', 'safe', 'suji', 'furiten'],
  },
  furiten: {
    id: 'furiten', title: 'Furiten',
    body: 'One of your winning tiles is in your own discard pile, so you cannot win on anyone\'s discard. You can still win by drawing it yourself.',
    terms: ['furiten'],
  },
  'v-sichuan': {
    id: 'v-sichuan', title: 'Sichuan Bloody Battle',
    body: 'No honors, no flowers, no chows: only Characters, Dots and Bamboo. First you choose a void suit to throw away. The hand keeps going after someone wins, until three players have won or the wall runs out.',
    terms: ['void', 'bloody', 'fan', 'gen'],
  },
  bloody: {
    id: 'bloody', title: 'The battle continues',
    body: 'Someone won, but in Sichuan the hand does not stop. They sit out while the rest keep playing for their own wins.',
    terms: ['bloody', 'kongpay'],
  },
  'v-taiwan': {
    id: 'v-taiwan', title: 'Taiwanese 16-tile',
    body: 'You hold 16 tiles and need five sets plus a pair. Scoring is in tai, which add up rather than double. Flowers count, and the dealer earns extra.',
    terms: ['sixteen', 'tai', 'flowers'],
  },
  // ---- bohr
  'bohr-intro': {
    id: 'bohr-intro', title: 'Bohr mode is on',
    body: 'Every discard is graded the moment you make it: green is best, amber is close, red is a mistake. The small number on each tile is how many copies are still unseen, and red edges mark tiles that are dangerous to throw. Act fast: your reaction time is tracked too.',
    terms: ['bohr', 'grade', 'live', 'outs'],
  },
};

export interface TipContext {
  v: PlayerView;
  waits: number;
  firstView: boolean;
  oppClaimed: boolean;
  oppRiichi: boolean;
  threat: boolean;
  bohr: boolean;
}

/** Tips whose trigger is true right now, in priority order. */
export function triggeredTips(c: TipContext): string[] {
  const { v } = c;
  const me = v.seats[v.you];
  const L = v.legal;
  const out: string[] = [];
  if (c.firstView) {
    out.push('welcome', 'layout');
    if (v.variant === 'riichi') out.push('v-riichi');
    if (v.variant === 'sichuan') out.push('v-sichuan');
    if (v.variant === 'taiwan') out.push('v-taiwan');
    if (v.rules.minFaan > 0 && v.variant !== 'riichi') out.push('minfaan');
    if (c.bohr) out.push('bohr-intro');
  }
  if (L.ron || L.tsumo) out.push('claim-win');
  if (L.kong || L.selfKongs.length) out.push('claim-kong');
  if (L.pung) out.push('claim-pung');
  if (L.chows.length) out.push('claim-chow');
  if (L.discard && L.riichi.length) out.push('riichi-offer');
  if (L.discard) out.push('your-turn');
  if (me.flowers.length) out.push('flower');
  if (c.waits > 0) out.push('ready');
  if (me.furiten) out.push('furiten');
  if (c.oppClaimed) out.push('opp-claim');
  if (c.oppRiichi) out.push('riichi-opp');
  else if (c.threat) out.push('danger');
  if (v.variant === 'sichuan' && v.wins.length > 0 && v.phase !== 'handOver') out.push('bloody');
  if (v.phase === 'handOver' && v.result) out.push(v.result.wins.length ? 'result-win' : 'result-draw');
  return out;
}
