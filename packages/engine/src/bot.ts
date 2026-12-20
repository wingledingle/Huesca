// AI players. Bots only see their own PlayerView (no peeking at other hands).
import type { Action, PlayerView } from './game';
import { shanten, ukeire } from './hand';
import { idx, isDragon, isHonor, isWind, KINDS, suitOf, Tile, TileKind, windKind } from './tiles';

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

function visibleCounts(v: PlayerView): number[] {
  const c = new Array(34).fill(0);
  for (const s of v.seats) {
    for (const t of s.discards) c[idx(t.k)]++;
    for (const m of s.melds) for (const t of m.tiles) if (t.k !== 'back') c[idx(t.k)]++;
  }
  return c;
}

function handCounts(tiles: Tile[]): number[] {
  const c = new Array(34).fill(0);
  for (const t of tiles) c[idx(t.k)]++;
  return c;
}

function dominantSuit(v: PlayerView): string | null {
  const me = v.seats[v.you];
  const tally: Record<string, number> = { m: 0, p: 0, s: 0 };
  for (const t of me.hand ?? []) { const su = suitOf(t.k); if (su) tally[su]++; }
  for (const m of me.melds) for (const t of m.tiles) { const su = suitOf(t.k); if (su) tally[su] += 1.5; }
  const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  return best[1] >= 5 ? best[0] : null;
}

function isValueHonor(k: TileKind, v: PlayerView): boolean {
  if (isDragon(k)) return true;
  if (!isWind(k)) return false;
  return k === windKind(v.seats[v.you].seatWind) || k === windKind(v.roundWind);
}

/** How dangerous is discarding `k` right now? 0 = safe, higher = riskier. */
function danger(k: TileKind, v: PlayerView, visible: number[]): number {
  let threat = 0;
  for (let i = 0; i < 4; i++) {
    if (i === v.you) continue;
    const s = v.seats[i];
    const melds = s.melds.length;
    threat = Math.max(threat, melds >= 3 ? 3 : melds === 2 ? 1.5 : 0);
    if (s.discards.some((t) => t.k === k)) return 0; // genbutsu-ish: they discarded it
  }
  if (v.wallCount < 30) threat += 1;
  if (threat === 0) return 0;
  const seen = visible[idx(k)];
  let d = isHonor(k) ? (seen >= 2 ? 0.2 : 0.8) : 1;
  if (!isHonor(k)) {
    const r = Number(k[1]);
    if (r === 1 || r === 9) d = 0.7;
    if (r >= 4 && r <= 6) d = 1.3;
  }
  return d * threat;
}

function rand(seedish: number) {
  const x = Math.sin(seedish * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function chooseDiscard(v: PlayerView, profile: BotProfile): number {
  const me = v.seats[v.you];
  const hand = me.hand!;
  const meldCount = me.melds.length;
  const counts = handCounts(hand);
  const visible = visibleCounts(v);
  const dom = profile.personality === 'flush' || profile.skill >= 2 ? dominantSuit(v) : null;

  const scored: { tile: Tile; score: number }[] = [];
  const seenKinds = new Set<string>();
  for (const t of hand) {
    if (seenKinds.has(t.k)) continue;
    seenKinds.add(t.k);
    const i = idx(t.k);
    counts[i]--;
    const sh = shanten(counts, meldCount);
    const uk = profile.skill >= 1 ? ukeire(counts, meldCount, visible).count : 0;
    counts[i]++;
    let score = -sh * 100 + uk * 2;

    // Honor handling
    if (isHonor(t.k)) {
      const n = counts[i];
      const value = isValueHonor(t.k, v);
      if (n === 1) score += value ? -4 : 6; // lone non-value honors are good discards
      if (n === 1 && visible[i] >= 2) score += 8; // dead honor
      if (value && n >= 2) score -= 25;
      if (profile.personality === 'honors' && value) score -= 15;
    } else if (dom) {
      if (suitOf(t.k) !== dom) score += profile.personality === 'flush' ? 18 : 5;
      else score -= profile.personality === 'flush' ? 10 : 2;
    }
    // defense
    const dw = profile.personality === 'defensive' ? 14 : profile.skill >= 2 ? 8 : profile.skill === 1 ? 3 : 0;
    score -= danger(t.k, v, visible) * dw * (sh >= 2 ? 1.5 : 0.6);
    // trickster noise
    if (profile.personality === 'trickster') score += rand(t.id + v.wallCount) * 30;
    if (profile.skill === 0) score += rand(t.id * 7 + v.wallCount) * 60;
    scored.push({ tile: t, score });
  }
  scored.sort((a, b) => b.score - a.score);
  // prefer discarding the just-drawn copy for nicer UX
  const pick = scored[0].tile;
  const drawn = hand.find((t) => t.id === v.drawnTileId);
  if (drawn && drawn.k === pick.k) return drawn.id;
  return pick.id;
}

function bestShantenAfterDiscard(counts: number[], meldCount: number): number {
  let best = 99;
  for (let i = 0; i < 34; i++) {
    if (!counts[i]) continue;
    counts[i]--;
    best = Math.min(best, shanten(counts, meldCount));
    counts[i]++;
  }
  return best;
}

export function decide(v: PlayerView, profile: BotProfile = DEFAULT_BOT): Action | null {
  const L = v.legal;
  const me = v.seats[v.you];
  if (!me.hand) return null;
  const novice = profile.skill === 0;

  if (L.tsumo) return { type: 'tsumo' };
  if (L.ron) {
    if (novice && rand(v.wallCount + v.eventSeq) < 0.15) return { type: 'pass' };
    return { type: 'ron' };
  }

  if (L.discard) {
    for (const k of L.selfKongs) {
      // kong unless it breaks a good shape (approximation: always kong honors, kong suited if shanten does not worsen)
      if (isHonor(k)) return { type: 'selfKong', kind: k };
      const c = handCounts(me.hand);
      const before = bestShantenAfterDiscard(c, me.melds.length);
      const i = idx(k);
      const take = Math.min(c[i], 4);
      c[i] -= take;
      const after = bestShantenAfterDiscard(c, me.melds.length + 1);
      if (after <= before) return { type: 'selfKong', kind: k };
    }
    return { type: 'discard', tileId: chooseDiscard(v, profile) };
  }

  if (L.pung || L.kong || L.chows.length) {
    const tile = v.lastDiscard!.tile;
    const counts = handCounts(me.hand);
    const cur = shanten(counts, me.melds.length);
    const dom = dominantSuit(v);
    const offSuit = profile.personality === 'flush' && dom && suitOf(tile.k) && suitOf(tile.k) !== dom;
    const value = isValueHonor(tile.k, v);
    const p = profile.personality;

    if (L.kong && !offSuit && (value || p === 'greedy' || cur <= 2)) return { type: 'kong' };

    if (L.pung && !offSuit) {
      const c = counts.slice();
      c[idx(tile.k)] -= 2;
      const after = bestShantenAfterDiscard(c, me.melds.length + 1);
      if (value && after <= cur) return { type: 'pung' };
      if (after < cur && p !== 'defensive') return { type: 'pung' };
      if (after <= cur && (p === 'greedy' || p === 'honors')) return { type: 'pung' };
      if (after < cur && p === 'defensive' && cur <= 1) return { type: 'pung' };
    }

    if (L.chows.length && !offSuit && p !== 'defensive' && p !== 'honors') {
      for (const ch of L.chows) {
        const c = counts.slice();
        const need = [...ch];
        need.splice(need.indexOf(tile.k), 1);
        for (const k of need) c[idx(k)]--;
        const after = bestShantenAfterDiscard(c, me.melds.length + 1);
        if (after < cur && (p === 'greedy' || cur <= 3 || profile.skill === 0)) return { type: 'chow', kinds: ch };
      }
    }
    return { type: 'pass' };
  }
  return null;
}

export { KINDS };
