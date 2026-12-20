// Tile model for Hong Kong style mahjong (136 playing tiles + 8 bonus tiles).
//
// Kinds:
//   m1..m9  characters (萬)      p1..p9  dots (筒)      s1..s9  bamboo (索)
//   we ws ww wn  winds (東南西北)
//   dr dg dw     dragons (中 發 白)
//   f1..f4 flowers (梅蘭菊竹)    x1..x4 seasons (春夏秋冬)

export type TileKind = string;

export interface Tile {
  id: number;
  k: TileKind;
  /** red five (aka dora) in Riichi */
  red?: boolean;
}

export const SUITS = ['m', 'p', 's'] as const;
export type Suit = (typeof SUITS)[number];
export const WINDS = ['we', 'ws', 'ww', 'wn'] as const;
export const DRAGONS = ['dr', 'dg', 'dw'] as const;
export const FLOWERS = ['f1', 'f2', 'f3', 'f4'] as const;
export const SEASONS = ['x1', 'x2', 'x3', 'x4'] as const;

/** The 34 playing kinds, in canonical sort order. Index into this array = kind index. */
export const KINDS: TileKind[] = [
  ...SUITS.flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${s}${n}`)),
  ...WINDS,
  ...DRAGONS,
];

const KIND_INDEX: Record<string, number> = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const BONUS_ORDER: Record<string, number> = Object.fromEntries(
  [...FLOWERS, ...SEASONS].map((k, i) => [k, 100 + i]),
);

export const idx = (k: TileKind): number => {
  const i = KIND_INDEX[k];
  if (i === undefined) throw new Error(`not a playing tile: ${k}`);
  return i;
};
export const kindAt = (i: number): TileKind => KINDS[i];

export const isBonus = (k: TileKind) => k[0] === 'f' || k[0] === 'x';
export const isSuited = (k: TileKind) => k[0] === 'm' || k[0] === 'p' || k[0] === 's';
export const isHonor = (k: TileKind) => k[0] === 'w' || k[0] === 'd';
export const isWind = (k: TileKind) => k[0] === 'w';
export const isDragon = (k: TileKind) => k[0] === 'd';
export const rankOf = (k: TileKind) => (isSuited(k) ? Number(k[1]) : 0);
export const suitOf = (k: TileKind) => (isSuited(k) ? (k[0] as Suit) : null);
export const isTerminal = (k: TileKind) => isSuited(k) && (k[1] === '1' || k[1] === '9');
export const isTerminalOrHonor = (k: TileKind) => isHonor(k) || isTerminal(k);

// index helpers for 34-arrays
export const idxIsSuited = (i: number) => i < 27;
export const idxRank = (i: number) => (i < 27 ? (i % 9) + 1 : 0);

export const sortKey = (k: TileKind) => KIND_INDEX[k] ?? BONUS_ORDER[k] ?? 999;
export const compareTiles = (a: Tile, b: Tile) => sortKey(a.k) - sortKey(b.k) || a.id - b.id;
export const sortTiles = (tiles: Tile[]) => [...tiles].sort(compareTiles);

export interface TileSetOpts {
  bonus: boolean; // flowers & seasons
  honors: boolean; // winds & dragons
  redFives: boolean; // one red five per suit
}

/** Build a set of tiles: 4 copies of each playing kind, plus optional bonus tiles. */
export function buildTileSet(opts: boolean | Partial<TileSetOpts> = true): Tile[] {
  const o: TileSetOpts = typeof opts === 'boolean' ? { bonus: opts, honors: true, redFives: false } : { bonus: false, honors: true, redFives: false, ...opts };
  const out: Tile[] = [];
  let id = 0;
  for (const k of KINDS) {
    if (!o.honors && isHonor(k)) continue;
    for (let c = 0; c < 4; c++) {
      const t: Tile = { id: id++, k };
      if (o.redFives && c === 0 && isSuited(k) && k[1] === '5') t.red = true;
      out.push(t);
    }
  }
  if (o.bonus) for (const k of [...FLOWERS, ...SEASONS]) out.push({ id: id++, k });
  return out;
}

/** The dora indicated by an indicator tile (Riichi): next in sequence, wrapping. */
export function doraFrom(indicator: TileKind): TileKind {
  if (isSuited(indicator)) {
    const n = rankOf(indicator);
    return `${indicator[0]}${n === 9 ? 1 : n + 1}`;
  }
  const wind = ['we', 'ws', 'ww', 'wn'];
  const wi = wind.indexOf(indicator);
  if (wi >= 0) return wind[(wi + 1) % 4];
  const dr = ['dw', 'dg', 'dr'];
  return dr[(dr.indexOf(indicator) + 1) % 3];
}

export function countsOf(kinds: TileKind[]): number[] {
  const c = new Array(34).fill(0);
  for (const k of kinds) c[idx(k)]++;
  return c;
}

/** Wind index 0..3 (E S W N) → wind kind. */
export const windKind = (w: number): TileKind => WINDS[w];

// ---------------------------------------------------------------------------
// Names (for UI / logs)

const NUM_ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const HONOR_ZH: Record<string, string> = {
  we: '東', ws: '南', ww: '西', wn: '北', dr: '中', dg: '發', dw: '白',
  f1: '梅', f2: '蘭', f3: '菊', f4: '竹', x1: '春', x2: '夏', x3: '秋', x4: '冬',
};
const HONOR_EN: Record<string, string> = {
  we: 'East Wind', ws: 'South Wind', ww: 'West Wind', wn: 'North Wind',
  dr: 'Red Dragon', dg: 'Green Dragon', dw: 'White Dragon',
  f1: 'Plum', f2: 'Orchid', f3: 'Chrysanthemum', f4: 'Bamboo Flower',
  x1: 'Spring', x2: 'Summer', x3: 'Autumn', x4: 'Winter',
};
const SUIT_EN: Record<string, string> = { m: 'Characters', p: 'Dots', s: 'Bamboo' };
const SUIT_ZH: Record<string, string> = { m: '萬', p: '筒', s: '索' };

export function tileNameZh(k: TileKind): string {
  if (isSuited(k)) return NUM_ZH[rankOf(k)] + SUIT_ZH[k[0]];
  return HONOR_ZH[k] ?? k;
}
export function tileNameEn(k: TileKind): string {
  if (isSuited(k)) return `${rankOf(k)} ${SUIT_EN[k[0]]}`;
  return HONOR_EN[k] ?? k;
}
export { NUM_ZH, HONOR_ZH };
