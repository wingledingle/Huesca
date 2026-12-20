// Taiwanese 16-tile mahjong scoring (台數).
import { decompositions } from './hand';
import type { FaanItem, ScoreResult } from './scoring';
import { idx, Tile, TileKind, windKind } from './tiles';

export const TAIWAN_BASE = 50;
export const TAIWAN_PER_TAI = 20;

export interface TaiwanWin {
  concealed: Tile[];
  melds: { type: 'chow' | 'pung' | 'kong'; kinds: TileKind[]; concealed: boolean }[];
  winTile: TileKind;
  selfDraw: boolean;
  seatWind: number;
  roundWind: number;
  flowers: TileKind[];
  lastTile: boolean;
  afterKong: boolean;
  robbingKong?: boolean;
  heavenly: boolean;
  earthly: boolean;
  waitCount: number; // number of distinct tiles the hand was waiting on
}

const it = (key: string, en: string, zh: string, f: number): FaanItem => ({ key, en, zh, faan: f });

export function taiwanScore(w: TaiwanWin): ScoreResult | null {
  const counts = new Array(34).fill(0);
  for (const t of w.concealed) counts[idx(t.k)]++;
  const winI = idx(w.winTile);
  const closed = w.melds.every((m) => m.concealed);
  const best: ScoreResult[] = [];
  for (const d of decompositions(counts)) {
    const handSets = d.sets.map((s) => ({ type: s.type as 'chow' | 'pung' | 'kong', i: s.i, concealed: true }));
    if (!w.selfDraw) {
      const inChow = handSets.some((s) => s.type === 'chow' && winI >= s.i && winI <= s.i + 2);
      if (!inChow && d.pair !== winI) {
        const p = handSets.find((s) => s.type === 'pung' && s.i === winI);
        if (p) p.concealed = false;
      }
    }
    const sets = [...w.melds.map((m) => ({ type: m.type, i: idx(m.kinds[0]), concealed: m.concealed })), ...handSets];
    if (sets.length !== 5) continue;
    const items: FaanItem[] = [];
    const pungs = sets.filter((s) => s.type !== 'chow');
    const chows = sets.filter((s) => s.type === 'chow');
    const all = new Array(34).fill(0);
    for (const s of sets) {
      if (s.type === 'chow') { all[s.i]++; all[s.i + 1]++; all[s.i + 2]++; } else all[s.i] += 3;
    }
    all[d.pair] += 2;
    const suits = new Set<number>();
    let honors = false;
    for (let i = 0; i < 34; i++) if (all[i]) (i < 27 ? suits.add(Math.floor(i / 9)) : (honors = true));

    if (closed && w.selfDraw) items.push(it('closedSelf', 'Concealed Self-Draw', '門清自摸', 3));
    else if (closed) items.push(it('closed', 'Concealed Hand', '門清', 1));
    else if (w.selfDraw) items.push(it('selfDraw', 'Self-Drawn', '自摸', 1));
    if (w.waitCount === 1) items.push(it('single', 'Single Wait', '獨聽', 1));
    if (!w.selfDraw && w.melds.length === 5 && w.melds.every((m) => !m.concealed)) items.push(it('allBeg', 'All Melded', '全求人', 2));
    if (chows.length === 5 && !honors && w.flowers.length === 0 && !w.selfDraw && w.waitCount > 1) items.push(it('pinghu', 'All Chows', '平胡', 2));
    if (pungs.length === 5) items.push(it('pungs', 'All Pungs', '碰碰胡', 4));
    const cp = pungs.filter((p) => p.concealed).length;
    if (cp === 5) items.push(it('five', 'Five Concealed Pungs', '五暗刻', 8));
    else if (cp === 4) items.push(it('four', 'Four Concealed Pungs', '四暗刻', 5));
    else if (cp === 3) items.push(it('three', 'Three Concealed Pungs', '三暗刻', 2));
    if (suits.size === 0) items.push(it('honors', 'All Honors', '字一色', 16));
    else if (suits.size === 1 && !honors) items.push(it('pure', 'Pure One Suit', '清一色', 8));
    else if (suits.size === 1) items.push(it('mixed', 'Mixed One Suit', '混一色', 4));
    const dp = pungs.filter((p) => p.i >= 31).length;
    if (dp === 3) items.push(it('bigDragons', 'Great Three Dragons', '大三元', 8));
    else if (dp === 2 && d.pair >= 31) items.push(it('smallDragons', 'Little Three Dragons', '小三元', 4));
    else for (const p of pungs.filter((x) => x.i >= 31)) items.push(it(`dragon${p.i}`, 'Dragon Pung', '三元牌', 1));
    const wp = pungs.filter((p) => p.i >= 27 && p.i <= 30).length;
    if (wp === 4) items.push(it('bigWinds', 'Great Four Winds', '大四喜', 16));
    else if (wp === 3 && d.pair >= 27 && d.pair <= 30) items.push(it('smallWinds', 'Little Four Winds', '小四喜', 8));
    else {
      if (pungs.some((p) => p.i === idx(windKind(w.seatWind)))) items.push(it('seatWind', 'Seat Wind', '門風', 1));
      if (pungs.some((p) => p.i === idx(windKind(w.roundWind)))) items.push(it('roundWind', 'Prevailing Wind', '圈風', 1));
    }
    // flowers
    const own = w.seatWind + 1;
    const fl = w.flowers.filter((f) => f[0] === 'f').length;
    const se = w.flowers.filter((f) => f[0] === 'x').length;
    if (fl + se === 8) items.push(it('eightImmortals', 'Eight Immortals Cross the Sea', '八仙過海', 8));
    else {
      if (fl === 4) items.push(it('flowerKong', 'Flower Set', '花槓', 2));
      else if (w.flowers.includes(`f${own}`)) items.push(it('ownFlower', 'Seat Flower', '正花', 1));
      if (se === 4) items.push(it('seasonKong', 'Season Set', '花槓', 2));
      else if (w.flowers.includes(`x${own}`)) items.push(it('ownSeason', 'Seat Season', '正花', 1));
    }
    if (w.afterKong && w.selfDraw) items.push(it('kongBloom', 'Blossom on the Kong', '槓上開花', 1));
    if (w.lastTile) items.push(w.selfDraw ? it('seaMoon', 'Moon from the Sea Bottom', '海底撈月', 1) : it('riverFish', 'Fish from the River Bottom', '河底撈魚', 1));
    if (w.robbingKong) items.push(it('robKong', 'Robbing the Kong', '搶槓', 1));
    if (w.heavenly) items.push(it('heavenly', 'Heavenly Hand', '天胡', 16));
    if (w.earthly) items.push(it('earthly', 'Earthly Hand', '地胡', 16));
    const tai = items.reduce((a, b) => a + b.faan, 0);
    best.push({ faan: tai, items, limit: tai >= 16, unit: 'tai' });
  }
  if (!best.length) return null;
  best.sort((a, b) => b.faan - a.faan);
  return best[0];
}

export const taiwanValue = (tai: number) => TAIWAN_BASE + TAIWAN_PER_TAI * tai;
