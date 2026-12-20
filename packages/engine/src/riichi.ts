// Japanese Riichi mahjong scoring: yaku, fu, dora and the points table.
import { decompositions, isSevenPairs, isThirteenOrphans } from './hand';
import type { FaanItem, ScoreResult } from './scoring';
import { doraFrom, idx, idxIsSuited, idxRank, Tile, TileKind, windKind } from './tiles';

export interface RiichiMeld {
  type: 'chow' | 'pung' | 'kong';
  kinds: TileKind[];
  concealed: boolean; // closed kan
}

export interface RiichiWin {
  concealed: Tile[]; // includes the winning tile
  melds: RiichiMeld[];
  meldTiles: Tile[]; // all tiles in melds (for red fives)
  winTile: TileKind;
  selfDraw: boolean;
  seatWind: number;
  roundWind: number;
  riichi: boolean;
  doubleRiichi: boolean;
  ippatsu: boolean;
  haitei: boolean; // last tile (tsumo) / houtei (ron)
  rinshan: boolean;
  chankan?: boolean;
  tenhou: boolean;
  chiihou: boolean;
  doraIndicators: TileKind[];
  uraIndicators: TileKind[];
}

type SetT = { type: 'chow' | 'pung' | 'kong'; i: number; open: boolean; concealedPung: boolean };
type Wait = 'ryanmen' | 'kanchan' | 'penchan' | 'tanki' | 'shanpon';

const it = (key: string, en: string, zh: string, han: number): FaanItem => ({ key, en, zh, faan: han });
const isTermI = (i: number) => i >= 27 || idxRank(i) === 1 || idxRank(i) === 9;
const isHonorI = (i: number) => i >= 27;
const isDragonI = (i: number) => i >= 31;
const GREEN = new Set([idx('s2'), idx('s3'), idx('s4'), idx('s6'), idx('s8'), idx('dg')]);

export function riichiScore(w: RiichiWin): ScoreResult | null {
  const counts = new Array(34).fill(0);
  for (const t of w.concealed) counts[idx(t.k)]++;
  const closed = w.melds.every((m) => m.concealed);
  const winI = idx(w.winTile);
  const candidates: ScoreResult[] = [];

  // Thirteen orphans
  if (w.melds.length === 0 && isThirteenOrphans(counts)) {
    const items = [it('kokushi', 'Kokushi Musou (Thirteen Orphans)', '国士無双', 13)];
    candidates.push(yakumanResult(items, 1));
  }
  // Seven pairs
  if (w.melds.length === 0 && isSevenPairs(counts)) {
    const r = scoreSevenPairs(w, counts);
    if (r) candidates.push(r);
  }
  // Standard
  for (const d of decompositions(counts)) {
    const hand: SetT[] = d.sets.map((s) => ({ type: s.type, i: s.i, open: false, concealedPung: s.type === 'pung' }));
    const melds: SetT[] = w.melds.map((m) => ({ type: m.type, i: idx(m.kinds[0]), open: !m.concealed, concealedPung: m.type !== 'chow' && m.concealed }));
    // every way the winning tile can be placed
    const options: { wait: Wait; setIdx: number }[] = [];
    if (d.pair === winI) options.push({ wait: 'tanki', setIdx: -1 });
    hand.forEach((s, j) => {
      if (s.type === 'pung' && s.i === winI) options.push({ wait: 'shanpon', setIdx: j });
      if (s.type === 'chow' && winI >= s.i && winI <= s.i + 2) {
        const pos = winI - s.i;
        const r = idxRank(s.i);
        let wait: Wait = 'ryanmen';
        if (pos === 1) wait = 'kanchan';
        else if ((pos === 2 && r === 1) || (pos === 0 && r === 7)) wait = 'penchan';
        options.push({ wait, setIdx: j });
      }
    });
    for (const o of options) {
      const sets = [...melds, ...hand.map((s, j) => (o.wait === 'shanpon' && j === o.setIdx && !w.selfDraw ? { ...s, concealedPung: false, openByRon: true } : { ...s }))];
      const r = scoreStandard(w, sets, d.pair, o.wait, closed);
      if (r) candidates.push(r);
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => basePoints(b) - basePoints(a) || b.faan - a.faan);
  return candidates[0];
}

function situational(w: RiichiWin, closed: boolean): FaanItem[] {
  const items: FaanItem[] = [];
  if (w.doubleRiichi) items.push(it('driichi', 'Double Riichi', 'ダブル立直', 2));
  else if (w.riichi) items.push(it('riichi', 'Riichi', '立直', 1));
  if (w.ippatsu) items.push(it('ippatsu', 'Ippatsu', '一発', 1));
  if (w.selfDraw && closed) items.push(it('tsumo', 'Menzen Tsumo (Closed Self-Draw)', '門前清自摸和', 1));
  if (w.haitei) items.push(w.selfDraw ? it('haitei', 'Haitei (Last Tile Draw)', '海底摸月', 1) : it('houtei', 'Houtei (Last Discard)', '河底撈魚', 1));
  if (w.rinshan) items.push(it('rinshan', 'Rinshan Kaihou (After a Kan)', '嶺上開花', 1));
  if (w.chankan) items.push(it('chankan', 'Chankan (Robbing a Kan)', '搶槓', 1));
  return items;
}

function doraItems(w: RiichiWin, kindsAll: number[]): FaanItem[] {
  const items: FaanItem[] = [];
  const countKind = (k: TileKind) => kindsAll[idx(k)] ?? 0;
  let dora = 0;
  for (const ind of w.doraIndicators) dora += countKind(doraFrom(ind));
  if (dora) items.push(it('dora', `Dora ×${dora}`, 'ドラ', dora));
  const red = [...w.concealed, ...w.meldTiles].filter((t) => t.red).length;
  if (red) items.push(it('aka', `Red Five ×${red}`, '赤ドラ', red));
  if (w.riichi) {
    let ura = 0;
    for (const ind of w.uraIndicators) ura += countKind(doraFrom(ind));
    if (ura) items.push(it('ura', `Ura Dora ×${ura}`, '裏ドラ', ura));
  }
  return items;
}

function allKinds(w: RiichiWin): number[] {
  const c = new Array(34).fill(0);
  for (const t of w.concealed) c[idx(t.k)]++;
  for (const m of w.melds) for (const k of m.kinds) c[idx(k)]++;
  return c;
}

function suitInfo(all: number[]) {
  const suits = new Set<number>();
  let honors = false;
  for (let i = 0; i < 34; i++) if (all[i]) (i < 27 ? suits.add(Math.floor(i / 9)) : (honors = true));
  return { suits, honors };
}

function scoreSevenPairs(w: RiichiWin, counts: number[]): ScoreResult | null {
  const all = allKinds(w);
  const yakuman: FaanItem[] = [];
  const { suits, honors } = suitInfo(all);
  if (suits.size === 0) yakuman.push(it('tsuuiisou', 'Tsuuiisou (All Honors)', '字一色', 13));
  if (w.tenhou) yakuman.push(it('tenhou', 'Tenhou (Heavenly Hand)', '天和', 13));
  if (w.chiihou) yakuman.push(it('chiihou', 'Chiihou (Earthly Hand)', '地和', 13));
  if (yakuman.length) return yakumanResult(yakuman, yakuman.length);
  const items = [...situational(w, true), it('chiitoi', 'Chiitoitsu (Seven Pairs)', '七対子', 2)];
  if (counts.every((n, i) => !n || !isTermI(i))) items.push(it('tanyao', 'Tanyao (All Simples)', '断幺九', 1));
  if (counts.every((n, i) => !n || isTermI(i))) items.push(it('honroutou', 'Honroutou (All Terminals & Honors)', '混老頭', 2));
  if (suits.size === 1) items.push(honors ? it('honitsu', 'Honitsu (Half Flush)', '混一色', 3) : it('chinitsu', 'Chinitsu (Full Flush)', '清一色', 6));
  return finish(items, doraItems(w, all), 25);
}

function scoreStandard(w: RiichiWin, sets: (SetT & { openByRon?: boolean })[], pair: number, wait: Wait, closed: boolean): ScoreResult | null {
  const all = allKinds(w);
  const seatW = idx(windKind(w.seatWind));
  const roundW = idx(windKind(w.roundWind));
  const pungs = sets.filter((s) => s.type !== 'chow');
  const chows = sets.filter((s) => s.type === 'chow');
  const kongs = sets.filter((s) => s.type === 'kong');
  const concealedPungs = pungs.filter((s) => s.concealedPung).length;
  const { suits, honors } = suitInfo(all);
  const setTiles = (s: SetT) => (s.type === 'chow' ? [s.i, s.i + 1, s.i + 2] : [s.i]);
  const valuePair = isDragonI(pair) || pair === seatW || pair === roundW;

  // ---- yakuman
  const ym: FaanItem[] = [];
  if (concealedPungs === 4) ym.push(it('suuankou', 'Suuankou (Four Concealed Triplets)', '四暗刻', 13));
  const dragonPungs = pungs.filter((s) => isDragonI(s.i)).length;
  if (dragonPungs === 3) ym.push(it('daisangen', 'Daisangen (Big Three Dragons)', '大三元', 13));
  const windPungs = pungs.filter((s) => s.i >= 27 && s.i <= 30).length;
  if (windPungs === 4) ym.push(it('daisuushii', 'Daisuushii (Big Four Winds)', '大四喜', 13));
  else if (windPungs === 3 && pair >= 27 && pair <= 30) ym.push(it('shousuushii', 'Shousuushii (Little Four Winds)', '小四喜', 13));
  if (suits.size === 0) ym.push(it('tsuuiisou', 'Tsuuiisou (All Honors)', '字一色', 13));
  if (!honors && all.every((n, i) => !n || isTermI(i))) ym.push(it('chinroutou', 'Chinroutou (All Terminals)', '清老頭', 13));
  if (all.every((n, i) => !n || GREEN.has(i))) ym.push(it('ryuuiisou', 'Ryuuiisou (All Green)', '緑一色', 13));
  if (kongs.length === 4) ym.push(it('suukantsu', 'Suukantsu (Four Kans)', '四槓子', 13));
  if (closed && w.melds.length === 0 && suits.size === 1 && !honors) {
    const base = Math.floor(all.findIndex((n) => n > 0) / 9) * 9;
    const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
    if (need.every((n, j) => all[base + j] >= n)) ym.push(it('chuuren', 'Chuuren Poutou (Nine Gates)', '九蓮宝燈', 13));
  }
  if (w.tenhou) ym.push(it('tenhou', 'Tenhou (Heavenly Hand)', '天和', 13));
  if (w.chiihou) ym.push(it('chiihou', 'Chiihou (Earthly Hand)', '地和', 13));
  if (ym.length) return yakumanResult(ym, ym.length);

  // ---- regular yaku
  const items = situational(w, closed);
  const pinfu = closed && chows.length === 4 && !valuePair && wait === 'ryanmen';
  if (pinfu) items.push(it('pinfu', 'Pinfu (No-Points Hand)', '平和', 1));
  if (all.every((n, i) => !n || !isTermI(i))) items.push(it('tanyao', 'Tanyao (All Simples)', '断幺九', 1));
  // peikou
  if (closed) {
    const chowKeys = chows.map((c) => c.i).sort((a, b) => a - b);
    let pairs = 0;
    for (let j = 0; j + 1 < chowKeys.length; j++) if (chowKeys[j] === chowKeys[j + 1]) { pairs++; j++; }
    if (pairs === 2) items.push(it('ryanpeikou', 'Ryanpeikou (Two Double Sequences)', '二盃口', 3));
    else if (pairs === 1) items.push(it('iipeikou', 'Iipeikou (Double Sequence)', '一盃口', 1));
  }
  for (const p of pungs) {
    if (isDragonI(p.i)) items.push(it(`yakuhai${p.i}`, `Yakuhai: ${['White', 'Green', 'Red'][[33, 32, 31].indexOf(p.i)] ?? ''} Dragon`, '役牌', 1));
    if (p.i === seatW) items.push(it('seatwind', 'Yakuhai: Seat Wind', '自風牌', 1));
    if (p.i === roundW) items.push(it('roundwind', 'Yakuhai: Round Wind', '場風牌', 1));
  }
  const op = (closedHan: number) => (closed ? closedHan : closedHan - 1);
  // sanshoku doujun / ittsu
  for (let r = 0; r < 7; r++) if ([0, 9, 18].every((b) => chows.some((c) => c.i === b + r))) { items.push(it('sanshoku', 'Sanshoku Doujun (Mixed Triple Sequence)', '三色同順', op(2))); break; }
  for (const b of [0, 9, 18]) if ([0, 3, 6].every((o) => chows.some((c) => c.i === b + o))) { items.push(it('ittsu', 'Ittsu (Pure Straight)', '一気通貫', op(2))); break; }
  // outside hands
  const everyGroupTerm = sets.every((s) => setTiles(s).some(isTermI)) && isTermI(pair);
  if (everyGroupTerm && chows.length > 0) {
    if (honors) items.push(it('chanta', 'Chanta (Half Outside Hand)', '混全帯幺九', op(2)));
    else items.push(it('junchan', 'Junchan (Fully Outside Hand)', '純全帯幺九', op(3)));
  }
  if (pungs.length === 4) items.push(it('toitoi', 'Toitoi (All Triplets)', '対々和', 2));
  if (concealedPungs === 3) items.push(it('sanankou', 'Sanankou (Three Concealed Triplets)', '三暗刻', 2));
  for (let r = 0; r < 9; r++) if ([0, 9, 18].every((b) => pungs.some((p) => p.i === b + r))) { items.push(it('sanshokudoukou', 'Sanshoku Doukou (Triple Triplets)', '三色同刻', 2)); break; }
  if (kongs.length === 3) items.push(it('sankantsu', 'Sankantsu (Three Kans)', '三槓子', 2));
  if (dragonPungs === 2 && isDragonI(pair)) items.push(it('shousangen', 'Shousangen (Little Three Dragons)', '小三元', 2));
  if (chows.length === 0 && all.every((n, i) => !n || isTermI(i))) items.push(it('honroutou', 'Honroutou (All Terminals & Honors)', '混老頭', 2));
  if (suits.size === 1) items.push(honors ? it('honitsu', 'Honitsu (Half Flush)', '混一色', op(3)) : it('chinitsu', 'Chinitsu (Full Flush)', '清一色', op(6)));

  // ---- fu
  let fu = 20;
  if (pinfu && w.selfDraw) fu = 20;
  else {
    if (closed && !w.selfDraw) fu += 10;
    if (w.selfDraw && !pinfu) fu += 2;
    for (const s of pungs) {
      let f = s.concealedPung ? 4 : 2;
      if (isTermI(s.i)) f *= 2;
      if (s.type === 'kong') f *= 4;
      fu += f;
    }
    if (isDragonI(pair)) fu += 2;
    if (pair === seatW) fu += 2;
    if (pair === roundW) fu += 2;
    if (wait === 'kanchan' || wait === 'penchan' || wait === 'tanki') fu += 2;
    fu = Math.ceil(fu / 10) * 10;
    if (!closed && fu === 20) fu = 30;
  }
  return finish(items, doraItems(w, all), fu);
}

function finish(yaku: FaanItem[], dora: FaanItem[], fu: number): ScoreResult | null {
  if (yaku.length === 0) return null; // no yaku: cannot win (dora alone does not count)
  const items = [...yaku, ...dora];
  const han = items.reduce((a, b) => a + b.faan, 0);
  const res: ScoreResult = { faan: han, items, limit: han >= 5, unit: 'han', fu };
  res.limitName = limitName(han, fu);
  return res;
}

function yakumanResult(items: FaanItem[], n: number): ScoreResult {
  return { faan: 13 * n, items, limit: true, unit: 'han', fu: 0, yakuman: n, limitName: n > 1 ? `${n}× Yakuman` : 'Yakuman' };
}

function limitName(han: number, fu: number) {
  if (han >= 13) return 'Kazoe Yakuman';
  if (han >= 11) return 'Sanbaiman';
  if (han >= 8) return 'Baiman';
  if (han >= 6) return 'Haneman';
  if (han >= 5 || fu * 2 ** (2 + han) >= 2000) return 'Mangan';
  return undefined;
}

/** Base points (before the dealer / non-dealer multipliers). */
export function basePoints(r: ScoreResult): number {
  if (r.yakuman) return 8000 * r.yakuman;
  const han = r.faan;
  if (han >= 13) return 8000;
  if (han >= 11) return 6000;
  if (han >= 8) return 4000;
  if (han >= 6) return 3000;
  return Math.min(2000, (r.fu ?? 30) * 2 ** (2 + han));
}

export const roundUp100 = (n: number) => Math.ceil(n / 100) * 100;
