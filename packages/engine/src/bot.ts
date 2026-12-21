// AI players. Bots only see their own PlayerView (no peeking at other hands).
import type { Action, PlayerView } from './game';
import { shanten, ShapeOpts, ukeire, waitsOf } from './hand';
import { doraFrom, idx, isDragon, isHonor, isTerminalOrHonor, isWind, KINDS, suitOf, Tile, TileKind, windKind } from './tiles';
import { variantOf } from './variants';

export type Personality =
  | 'balanced' // solid all-rounder
  | 'greedy' // claims everything it can (Zhu Bajie)
  | 'flush' // chases one-suit hands (Dragon Kings)
  | 'defensive' // avoids feeding others (Sha Wujing, Buddha)
  | 'trickster' // unpredictable (White Bone Demon)
  | 'honors'; // hoards dragons and winds (Heavenly generals)

export interface BotProfile {
  personality: Personality;
  /** 0 = novice, 1 = adept, 2 = master, 3 = immortal */
  skill: number;
}

export const DEFAULT_BOT: BotProfile = { personality: 'balanced', skill: 1 };

export function visibleCounts(v: PlayerView): number[] {
  const c = new Array(34).fill(0);
  for (const s of v.seats) {
    for (const t of s.discards) c[idx(t.k)]++;
    for (const m of s.melds) for (const t of m.tiles) if (t.k !== 'back') c[idx(t.k)]++;
  }
  for (const t of v.doraIndicators ?? []) c[idx(t.k)]++;
  return c;
}

export function handCounts(tiles: Tile[]): number[] {
  const c = new Array(34).fill(0);
  for (const t of tiles) if (t.k[0] !== 'f' && t.k[0] !== 'x') c[idx(t.k)]++;
  return c;
}

function dominantSuit(v: PlayerView): string | null {
  const me = v.seats[v.you];
  const tally: Record<string, number> = { m: 0, p: 0, s: 0 };
  for (const t of me.hand ?? []) { const su = suitOf(t.k); if (su) tally[su]++; }
  for (const m of me.melds) for (const t of m.tiles) { const su = suitOf(t.k); if (su) tally[su] += 1.5; }
  if (me.voidSuit) delete tally[me.voidSuit];
  const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 5 ? best[0] : null;
}

function isValueHonor(k: TileKind, v: PlayerView): boolean {
  if (isDragon(k)) return true;
  if (!isWind(k)) return false;
  return k === windKind(v.seats[v.you].seatWind) || k === windKind(v.roundWind);
}

/** Threat level of each opponent (0 none .. 4 riichi). */
export function threats(v: PlayerView): number[] {
  return v.seats.map((s, i) => {
    if (i === v.you || s.won) return 0;
    if (s.riichiTileId !== null) return 4;
    const m = s.melds.filter((x) => !x.concealed).length;
    return m >= 3 ? 3 : m === 2 ? 1.5 : 0;
  });
}

/** How dangerous is discarding `k` right now? 0 = safe, higher = riskier. */
export function danger(k: TileKind, v: PlayerView, visible: number[]): number {
  const th = threats(v);
  let total = 0;
  for (let i = 0; i < 4; i++) {
    if (!th[i]) continue;
    const s = v.seats[i];
    if (s.discards.some((t) => t.k === k)) continue; // their own discard: safe against them
    const seen = visible[idx(k)];
    let d = isHonor(k) ? (seen >= 3 ? 0.05 : seen === 2 ? 0.3 : 0.8) : 1;
    if (!isHonor(k)) {
      const r = Number(k[1]);
      if (r === 1 || r === 9) d = 0.7;
      else if (r >= 4 && r <= 6) d = 1.3;
      // suji: 1-4-7 / 2-5-8 / 3-6-9 partially protected if they discarded the partner
      const su = k[0];
      const partners = [r - 3, r + 3].filter((x) => x >= 1 && x <= 9).map((x) => `${su}${x}`);
      if (partners.some((p) => s.discards.some((t) => t.k === p))) d *= 0.55;
    }
    total += d * th[i];
  }
  if (v.wallCount < 20) total *= 1.3;
  return total;
}

function rand(seedish: number) {
  const x = Math.sin(seedish * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function shapeOf(v: PlayerView): ShapeOpts {
  return variantOf(v.variant).shape;
}

export interface DiscardEval {
  tileId: number;
  k: TileKind;
  shanten: number;
  ukeire: number;
  score: number;
}

/** Score every legal discard. Higher score = better discard. */
export function evaluateDiscards(v: PlayerView, profile: BotProfile, opts: { noise?: boolean } = {}): DiscardEval[] {
  const me = v.seats[v.you];
  const hand = me.hand!;
  const shape = shapeOf(v);
  const meldCount = me.melds.length;
  const counts = handCounts(hand);
  // in Sichuan the void suit is dead weight: evaluate shape without it
  if (me.voidSuit) for (const t of hand) if (t.k[0] === me.voidSuit) counts[idx(t.k)] = 0;
  const visible = visibleCounts(v);
  const dom = profile.personality === 'flush' || profile.skill >= 2 || (v.variant === 'sichuan' && profile.skill >= 1) ? dominantSuit(v) : null;
  const flushy = profile.personality === 'flush' || v.variant === 'sichuan';
  const allowed = v.legal.discardable ? new Set(v.legal.discardable) : null;
  const noise = opts.noise ?? true;
  const out: DiscardEval[] = [];
  const seenKinds = new Set<string>();
  for (const t of hand) {
    if (allowed && !allowed.has(t.id)) continue;
    if (seenKinds.has(t.k)) continue;
    seenKinds.add(t.k);
    const i = idx(t.k);
    const isVoid = me.voidSuit && t.k[0] === me.voidSuit;
    if (!isVoid) counts[i]--;
    const sh = shanten(counts, meldCount, shape);
    const uk = profile.skill >= 1 || !noise ? ukeire(counts, meldCount, visible, shape).count : 0;
    if (!isVoid) counts[i]++;
    let score = -sh * 100 + uk * 2;
    if (isHonor(t.k)) {
      const n = counts[i];
      const value = isValueHonor(t.k, v);
      if (n === 1) score += value ? -4 : 6;
      if (n === 1 && visible[i] >= 2) score += 8;
      if (value && n >= 2) score -= 25;
      if (profile.personality === 'honors' && value) score -= 15;
    } else if (dom) {
      if (suitOf(t.k) !== dom) score += flushy ? 18 : 5;
      else score -= flushy ? 10 : 2;
    }
    if (v.variant === 'riichi') {
      if (t.red) score -= 6;
      if (v.doraIndicators.some((d) => doraFrom(d.k) === t.k)) score -= 4;
      if (isTerminalOrHonor(t.k) && !isValueHonor(t.k, v)) score += 2; // keep tanyao possible
    }
    const dw = profile.personality === 'defensive' ? 14 : profile.skill >= 2 ? 8 : profile.skill === 1 ? 3 : 0;
    score -= danger(t.k, v, visible) * dw * (sh >= 2 ? 1.6 : sh === 1 ? 0.8 : 0.4);
    if (noise && profile.personality === 'trickster') score += rand(t.id + v.wallCount) * 30;
    if (noise && profile.skill === 0) score += rand(t.id * 7 + v.wallCount) * 60;
    out.push({ tileId: t.id, k: t.k, shanten: sh, ukeire: uk, score });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

export function chooseDiscard(v: PlayerView, profile: BotProfile): number {
  const evals = evaluateDiscards(v, profile);
  const hand = v.seats[v.you].hand!;
  const pick = evals[0];
  const drawn = hand.find((t) => t.id === v.drawnTileId);
  if (drawn && drawn.k === pick.k && (!v.legal.discardable || v.legal.discardable.includes(drawn.id))) return drawn.id;
  return pick.tileId;
}

function bestShantenAfterDiscard(counts: number[], meldCount: number, shape: ShapeOpts): number {
  let best = 99;
  for (let i = 0; i < 34; i++) {
    if (!counts[i]) continue;
    counts[i]--;
    best = Math.min(best, shanten(counts, meldCount, shape));
    counts[i]++;
  }
  return best;
}

function chooseVoid(v: PlayerView): string {
  const hand = v.seats[v.you].hand ?? [];
  const score = (su: string) => {
    const ts = hand.filter((t) => t.k[0] === su);
    const c = handCounts(ts);
    const pairs = c.filter((n) => n >= 2).length;
    return ts.length + pairs * 1.5;
  };
  return ['m', 'p', 's'].sort((a, b) => score(a) - score(b))[0];
}

/** Would calling keep a Riichi hand winnable (needs a yaku once opened)? */
function riichiCallOk(v: PlayerView, k: TileKind, after: number[]): boolean {
  if (isValueHonor(k, v)) return true;
  // already holding a value-honor pung/pair-for-pung?
  const me = v.seats[v.you];
  if (me.melds.some((m) => isValueHonor(m.tiles[0].k, v) && m.type !== 'chow')) return true;
  // tanyao: every remaining tile and the called tile are simples
  const allSimple = !isTerminalOrHonor(k) && after.every((n, i) => !n || !isTerminalOrHonor(KINDS[i])) &&
    me.melds.every((m) => m.tiles.every((t) => t.k === 'back' || !isTerminalOrHonor(t.k)));
  return allSimple;
}

export function decide(v: PlayerView, profile: BotProfile = DEFAULT_BOT): Action | null {
  const L = v.legal;
  const me = v.seats[v.you];
  if (!me.hand) return null;
  const novice = profile.skill === 0;
  const shape = shapeOf(v);

  if (L.chooseVoid) return { type: 'void', suit: chooseVoid(v) };
  if (L.tsumo) return { type: 'tsumo' };
  if (L.ron) {
    if (novice && rand(v.wallCount + v.eventSeq) < 0.15) return { type: 'pass' };
    return { type: 'ron' };
  }

  if (L.discard) {
    for (const k of L.selfKongs) {
      if (isHonor(k)) return { type: 'selfKong', kind: k };
      const c = handCounts(me.hand);
      const before = bestShantenAfterDiscard(c, me.melds.length, shape);
      const i = idx(k);
      c[i] -= Math.min(c[i], 4);
      const after = bestShantenAfterDiscard(c, me.melds.length + 1, shape);
      if (after <= before) return { type: 'selfKong', kind: k };
    }
    if (L.riichi.length) {
      // pick the riichi discard with the most live waits
      const visible = visibleCounts(v);
      let best: { id: number; live: number } | null = null;
      for (const id of L.riichi) {
        const rest = me.hand.filter((t) => t.id !== id);
        const c = handCounts(rest);
        const waits = waitsOf(c, me.melds.length, shape);
        const live = waits.reduce((a, i) => a + Math.max(0, 4 - c[i] - visible[i]), 0);
        if (waits.some((i) => me.discards.some((t) => idx(t.k) === i))) continue; // would be furiten
        if (!best || live > best.live) best = { id, live };
      }
      const willing = best && (best.live >= 3 || profile.personality === 'greedy' || profile.skill === 0) &&
        !(profile.personality === 'trickster' && rand(v.eventSeq) < 0.3);
      if (best && willing) return { type: 'riichi', tileId: best.id };
    }
    return { type: 'discard', tileId: chooseDiscard(v, profile) };
  }

  if (L.pung || L.kong || L.chows.length) {
    const tile = v.lastDiscard!.tile;
    const counts = handCounts(me.hand);
    const cur = shanten(counts, me.melds.length, shape);
    const dom = dominantSuit(v);
    const offSuit = profile.personality === 'flush' && dom && suitOf(tile.k) && suitOf(tile.k) !== dom;
    const value = isValueHonor(tile.k, v);
    const p = profile.personality;
    const riichi = v.variant === 'riichi';

    if (L.kong && !offSuit && (value || p === 'greedy' || cur <= 2) && (!riichi || riichiCallOk(v, tile.k, counts))) return { type: 'kong' };

    if (L.pung && !offSuit) {
      const c = counts.slice();
      c[idx(tile.k)] -= 2;
      const after = bestShantenAfterDiscard(c, me.melds.length + 1, shape);
      const ok = !riichi || riichiCallOk(v, tile.k, c);
      if (ok) {
        if (value && after <= cur) return { type: 'pung' };
        if (after < cur && p !== 'defensive') return { type: 'pung' };
        if (after <= cur && (p === 'greedy' || p === 'honors')) return { type: 'pung' };
        if (after < cur && p === 'defensive' && cur <= 1) return { type: 'pung' };
      }
    }

    if (L.chows.length && !offSuit && p !== 'defensive' && p !== 'honors') {
      for (const ch of L.chows) {
        const c = counts.slice();
        const need = [...ch];
        need.splice(need.indexOf(tile.k), 1);
        for (const k of need) c[idx(k)]--;
        if (riichi && !riichiCallOk(v, tile.k, c)) continue;
        const after = bestShantenAfterDiscard(c, me.melds.length + 1, shape);
        if (after < cur && (p === 'greedy' || cur <= 3 || profile.skill === 0)) return { type: 'chow', kinds: ch };
      }
    }
    return { type: 'pass' };
  }
  return null;
}

export { KINDS };
