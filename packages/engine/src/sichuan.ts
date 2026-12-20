// Sichuan "Bloody Battle" (血战到底) scoring. 108 suit tiles, no honors, no chows.
import { decompositions } from './hand';
import type { FaanItem, ScoreResult } from './scoring';
import { idx, idxRank, Tile, TileKind } from './tiles';

export const SICHUAN_CAP = 5;
export const SICHUAN_UNIT = 10;

export interface SichuanWin {
  concealed: Tile[];
  melds: { type: 'chow' | 'pung' | 'kong'; kinds: TileKind[]; concealed: boolean }[];
  winTile: TileKind;
  selfDraw: boolean;
  voidSuit: string | null;
  afterKong: boolean; // 杠上花 (self-draw after kong)
  kongDiscard: boolean; // 杠上炮 (won on a discard made right after a kong)
  robbingKong?: boolean;
  lastTile: boolean;
  heavenly: boolean;
  earthly: boolean;
}

const it = (key: string, en: string, zh: string, f: number): FaanItem => ({ key, en, zh, faan: f });

export function sichuanScore(w: SichuanWin): ScoreResult | null {
  const allKinds = [...w.concealed.map((t) => t.k), ...w.melds.flatMap((m) => m.kinds)];
  if (w.voidSuit && allKinds.some((k) => k[0] === w.voidSuit)) return null; // still holding the void suit
  const counts = new Array(34).fill(0);
  for (const t of w.concealed) counts[idx(t.k)]++;
  const all = new Array(34).fill(0);
  for (const k of allKinds) all[idx(k)]++;
  const suits = new Set(allKinds.map((k) => k[0]));
  const pure = suits.size === 1;
  // roots (根): each set of four identical tiles anywhere in the hand
  const roots = all.filter((n) => n === 4).length;

  const candidates: FaanItem[][] = [];
  // seven pairs (four of a kind may count as two pairs)
  if (w.melds.length === 0 && w.concealed.length === 14 && counts.every((n) => n % 2 === 0)) {
    const items: FaanItem[] = [];
    if (roots > 0) items.push(it('dragon7', 'Dragon Seven Pairs', '龍七對', 3));
    else items.push(it('seven', 'Seven Pairs', '七對', 2));
    if (pure) items.push(it('pure', 'Pure One Suit', '清一色', 2));
    const extraRoots = Math.max(0, roots - 1);
    if (extraRoots) items.push(it('root', `Root ×${extraRoots}`, '根', extraRoots));
    candidates.push(items);
  }
  for (const d of decompositions(counts)) {
    const items: FaanItem[] = [];
    const sets = [...d.sets.map((s) => ({ type: s.type as string, i: s.i })), ...w.melds.map((m) => ({ type: m.type as string, i: idx(m.kinds[0]) }))];
    const allPungs = sets.every((s) => s.type !== 'chow');
    const r258 = (i: number) => [2, 5, 8].includes(idxRank(i));
    if (allPungs && sets.every((s) => r258(s.i)) && r258(d.pair)) items.push(it('jiang', 'All 2-5-8 Pungs', '將對', 3));
    else if (allPungs) items.push(it('pungs', 'All Pungs', '對對胡', 1));
    if (pure) items.push(it('pure', 'Pure One Suit', '清一色', 2));
    const term = (i: number) => idxRank(i) === 1 || idxRank(i) === 9;
    if (sets.every((s) => (s.type === 'chow' ? term(s.i) || term(s.i + 2) : term(s.i))) && term(d.pair)) items.push(it('yaojiu', 'Terminals in Every Set', '帶幺九', 2));
    if (w.melds.length === 4 && w.concealed.length === 2) items.push(it('hook', 'Golden Hook', '金鉤釣', 1));
    if (roots) items.push(it('root', `Root ×${roots}`, '根', roots));
    if (!items.length) items.push(it('plain', 'Plain Win', '平胡', 0));
    candidates.push(items);
  }
  if (!candidates.length) return null;
  const situ: FaanItem[] = [];
  if (w.selfDraw) situ.push(it('zimo', 'Self-Drawn', '自摸', 1));
  if (w.afterKong && w.selfDraw) situ.push(it('kongbloom', 'Blossom on the Kong', '槓上花', 1));
  if (w.kongDiscard && !w.selfDraw) situ.push(it('kongcannon', 'Cannon after a Kong', '槓上炮', 1));
  if (w.robbingKong) situ.push(it('robkong', 'Robbing the Kong', '搶槓胡', 1));
  if (w.lastTile) situ.push(it('seabottom', w.selfDraw ? 'Moon from the Sea Bottom' : 'Fish from the River Bottom', w.selfDraw ? '海底撈月' : '海底炮', 1));
  if (w.heavenly) situ.push(it('heavenly', 'Heavenly Hand', '天胡', SICHUAN_CAP));
  if (w.earthly) situ.push(it('earthly', 'Earthly Hand', '地胡', SICHUAN_CAP));
  const scored = candidates.map((c) => {
    const items = [...c, ...situ];
    const raw = items.reduce((a, b) => a + b.faan, 0);
    return { faan: Math.min(SICHUAN_CAP, raw), items, limit: raw >= SICHUAN_CAP, unit: 'fan' as const };
  });
  scored.sort((a, b) => b.faan - a.faan);
  return scored[0];
}

export const sichuanValue = (fan: number) => SICHUAN_UNIT * 2 ** Math.min(SICHUAN_CAP, fan);
