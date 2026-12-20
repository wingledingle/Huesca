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

/** Build a full set of tiles. 4 copies of each playing kind, plus one of each bonus tile. */
export function buildTileSet(withBonus = true): Tile[] {
  const out: Tile[] = [];
  let id = 0;
  for (const k of KINDS) for (let c = 0; c < 4; c++) out.push({ id: id++, k });
  if (withBonus) for (const k of [...FLOWERS, ...SEASONS]) out.push({ id: id++, k });
  return out;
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
