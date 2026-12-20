// Hong Kong style faan scoring.
import { decompositions, isSevenPairs, isThirteenOrphans, Decomposition } from './hand';
import { idx, idxIsSuited, idxRank, isTerminalOrHonor, KINDS, TileKind, windKind } from './tiles';

export interface MeldInfo {
  type: 'chow' | 'pung' | 'kong';
  /** kinds of the meld (3 for chow/pung, 4 for kong) */
  kinds: TileKind[];
  /** true for a concealed kong */
  concealed: boolean;
}

export interface WinContext {
  /** concealed tiles including the winning tile */
  concealed: TileKind[];
  melds: MeldInfo[];
  winTile: TileKind;
  selfDraw: boolean;
  seatWind: number; // 0..3
  roundWind: number; // 0..3
  flowers: TileKind[];
  lastTile: boolean; // won on the last tile of the wall
  kongReplacement: boolean; // won on a tile drawn after a kong
  robbingKong?: boolean;
  heavenly?: boolean; // dealer wins on initial deal
  earthly?: boolean; // non-dealer wins on dealer's first discard
  /** count flowers toward score */
  useFlowers: boolean;
}

export interface FaanItem {
  key: string;
  en: string;
  zh: string;
  faan: number;
}

export interface ScoreResult {
  /** total points of the hand in the variant's unit (faan / han / fan / tai) */
  faan: number;
  items: FaanItem[];
  limit: boolean;
  unit?: 'faan' | 'han' | 'fan' | 'tai';
  /** Riichi only */
  fu?: number;
  yakuman?: number;
  limitName?: string;
}

export const LIMIT_FAAN = 13;

const item = (key: string, en: string, zh: string, faan: number): FaanItem => ({ key, en, zh, faan });

interface SetInfo {
  type: 'chow' | 'pung' | 'kong';
  i: number; // pung kind index or lowest chow index
  concealed: boolean; // concealed (for pungs: formed in hand)
}

/** Score the best interpretation of a winning hand. Returns null if not a winning shape. */
export function scoreHand(ctx: WinContext): ScoreResult | null {
  const counts = new Array(34).fill(0);
  for (const k of ctx.concealed) counts[idx(k)]++;
  const meldSets: SetInfo[] = ctx.melds.map((m) => ({
    type: m.type,
    i: idx(m.kinds[0]),
    concealed: m.concealed,
  }));
  const total = ctx.concealed.length + ctx.melds.length * 3;
  if (total !== 14) return null;

  const candidates: ScoreResult[] = [];

  for (const d of decompositions(counts)) {
    candidates.push(scoreStandard(ctx, d, meldSets));
  }
  if (ctx.melds.length === 0 && isSevenPairs(counts)) {
    candidates.push(scoreSevenPairs(ctx, counts));
  }
  if (ctx.melds.length === 0 && isThirteenOrphans(counts)) {
    const items = [item('orphans', 'Thirteen Orphans', '十三么', LIMIT_FAAN)];
    candidates.push({ faan: LIMIT_FAAN, items, limit: true });
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.faan - a.faan);
  return candidates[0];
}

function commonItems(ctx: WinContext, concealedHand: boolean): FaanItem[] {
  const items: FaanItem[] = [];
  if (ctx.selfDraw) items.push(item('selfDraw', 'Self-Drawn', '自摸', 1));
  if (concealedHand) items.push(item('concealed', 'Concealed Hand', '門前清', 1));
  if (ctx.lastTile) items.push(item('lastTile', 'Moon from the Sea Bottom', '海底撈月', 1));
  if (ctx.kongReplacement) items.push(item('kongBloom', 'Blossom on the Kong', '槓上開花', 1));
  if (ctx.robbingKong) items.push(item('robKong', 'Robbing the Kong', '搶槓', 1));
  if (ctx.useFlowers) {
    if (ctx.flowers.length === 0) items.push(item('noFlowers', 'No Flowers', '無花', 1));
    const own = ctx.seatWind + 1;
    const fl = ctx.flowers.filter((f) => f[0] === 'f').length;
    const se = ctx.flowers.filter((f) => f[0] === 'x').length;
    if (fl === 4) items.push(item('allFlowers', 'Four Flowers', '一台花', 2));
    else if (ctx.flowers.includes(`f${own}`)) items.push(item('ownFlower', 'Seat Flower', '正花', 1));
    if (se === 4) items.push(item('allSeasons', 'Four Seasons', '一台季', 2));
    else if (ctx.flowers.includes(`x${own}`)) items.push(item('ownSeason', 'Seat Season', '正季', 1));
  }
  return items;
}

function finish(items: FaanItem[]): ScoreResult {
  const limitItem = items.find((i) => i.faan >= LIMIT_FAAN);
  if (limitItem) {
    const lim = items.filter((i) => i.faan >= LIMIT_FAAN);
    return { faan: LIMIT_FAAN, items: lim, limit: true };
  }
  const faan = Math.min(LIMIT_FAAN, items.reduce((a, b) => a + b.faan, 0));
  return { faan, items, limit: faan >= LIMIT_FAAN };
}

function scoreSevenPairs(ctx: WinContext, counts: number[]): ScoreResult {
  const items = commonItems(ctx, true);
  items.push(item('sevenPairs', 'Seven Pairs', '七對子', 4));
  items.push(...suitItems(counts));
  return finish(items);
}

function suitItems(allCounts: number[]): FaanItem[] {
  const suits = new Set<number>();
  let honors = false;
  for (let i = 0; i < 34; i++) {
    if (!allCounts[i]) continue;
    if (i < 27) suits.add(Math.floor(i / 9));
    else honors = true;
  }
  if (suits.size === 0) return [item('allHonors', 'All Honors', '字一色', LIMIT_FAAN)];
  if (suits.size === 1 && !honors) return [item('pureSuit', 'Pure One Suit', '清一色', 7)];
  if (suits.size === 1 && honors) return [item('mixedSuit', 'Mixed One Suit', '混一色', 3)];
  return [];
}

function scoreStandard(ctx: WinContext, d: Decomposition, meldSets: SetInfo[]): ScoreResult {
  const winI = idx(ctx.winTile);
  // Sets from the concealed decomposition. A pung completed by a discard counts as exposed.
  const handSets: SetInfo[] = d.sets.map((s) => ({ type: s.type, i: s.i, concealed: true }));
  if (!ctx.selfDraw) {
    // If the winning tile can only be placed in a pung, that pung is "exposed" (claimed).
    const inChow = handSets.some((s) => s.type === 'chow' && winI >= s.i && winI <= s.i + 2);
    const pairIsWin = d.pair === winI;
    if (!inChow && !pairIsWin) {
      const p = handSets.find((s) => s.type === 'pung' && s.i === winI);
      if (p) p.concealed = false;
    }
  }
  const sets = [...meldSets, ...handSets];
  const concealedHand = meldSets.every((m) => m.concealed);

  const all = new Array(34).fill(0);
  for (const s of sets) {
    if (s.type === 'chow') { all[s.i]++; all[s.i + 1]++; all[s.i + 2]++; }
    else all[s.i] += 3;
  }
  all[d.pair] += 2;

  const items = commonItems(ctx, concealedHand);
  const pungs = sets.filter((s) => s.type !== 'chow');
  const chows = sets.filter((s) => s.type === 'chow');
  const kongs = sets.filter((s) => s.type === 'kong');

  const seatW = idx(windKind(ctx.seatWind));
  const roundW = idx(windKind(ctx.roundWind));
  const isDragonI = (i: number) => i >= 31;
  const isWindI = (i: number) => i >= 27 && i <= 30;

  // Limit hands
  if (kongs.length === 4) items.push(item('fourKongs', 'Eighteen Arhats', '十八羅漢', LIMIT_FAAN));
  if (pungs.length === 4 && pungs.every((p) => p.concealed) && ctx.selfDraw)
    items.push(item('fourConcealed', 'Four Concealed Pungs', '坎坎胡', LIMIT_FAAN));
  const allTerminals = pungs.length === 4 && [...pungs.map((p) => p.i), d.pair].every((i) => idxIsSuited(i) && (idxRank(i) === 1 || idxRank(i) === 9));
  if (allTerminals) items.push(item('allTerminals', 'All Terminals', '清么九', LIMIT_FAAN));
  if (ctx.heavenly) items.push(item('heavenly', 'Heavenly Hand', '天糊', LIMIT_FAAN));
  if (ctx.earthly) items.push(item('earthly', 'Earthly Hand', '地糊', LIMIT_FAAN));

  // Dragons
  const dragonPungs = pungs.filter((p) => isDragonI(p.i));
  if (dragonPungs.length === 3) items.push(item('bigDragons', 'Great Three Dragons', '大三元', 8));
  else if (dragonPungs.length === 2 && isDragonI(d.pair)) items.push(item('smallDragons', 'Little Three Dragons', '小三元', 5));
  else for (const p of dragonPungs) items.push(item(`dragon${p.i}`, `${dragonName(p.i)} Pung`, `${dragonZh(p.i)}刻`, 1));

  // Winds
  const windPungs = pungs.filter((p) => isWindI(p.i));
  if (windPungs.length === 4) items.push(item('bigWinds', 'Great Four Winds', '大四喜', LIMIT_FAAN));
  else if (windPungs.length === 3 && isWindI(d.pair)) items.push(item('smallWinds', 'Little Four Winds', '小四喜', 6));
  else {
    if (windPungs.some((p) => p.i === seatW)) items.push(item('seatWind', 'Seat Wind', '門風', 1));
    if (windPungs.some((p) => p.i === roundW)) items.push(item('roundWind', 'Prevailing Wind', '圈風', 1));
  }

  // Shape
  if (pungs.length === 4) items.push(item('allPungs', 'All Pungs', '對對糊', 3));
  const valuePair = isDragonI(d.pair) || d.pair === seatW || d.pair === roundW;
  if (chows.length === 4 && !valuePair) items.push(item('allChows', 'All Chows', '平糊', 1));
  const allTermHonor = pungs.length === 4 && [...pungs.map((p) => p.i), d.pair].every((i) => isTerminalOrHonor(KINDS[i]));
  if (allTermHonor && !allTerminals && all.slice(0, 27).some((n) => n > 0))
    items.push(item('mixedTerminals', 'Mixed Terminals', '混么九', 1));

  items.push(...suitItems(all));
  return finish(items);
}

const dragonName = (i: number) => ['Red Dragon', 'Green Dragon', 'White Dragon'][i - 31];
const dragonZh = (i: number) => ['中', '發', '白'][i - 31];

/** Points a single payer pays for a given faan. */
export function faanValue(faan: number): number {
  const table = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384];
  return 8 * table[Math.max(0, Math.min(LIMIT_FAAN, faan))];
}
