// Hand analysis: winning decompositions and shanten (tiles-from-ready) counting.
import { idxIsSuited, idxRank } from './tiles';

export interface SetDecomp {
  type: 'chow' | 'pung';
  /** kind index of the pung tile, or the lowest tile of a chow */
  i: number;
}
export interface Decomposition {
  pair: number;
  sets: SetDecomp[];
}

/** All ways to split `counts` (which must hold exactly 3n+2 tiles) into a pair + n sets. */
export function decompositions(counts: number[]): Decomposition[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total % 3 !== 2) return [];
  const out: Decomposition[] = [];
  const c = counts.slice();
  for (let p = 0; p < 34; p++) {
    if (c[p] < 2) continue;
    c[p] -= 2;
    const sets: SetDecomp[] = [];
    const rec = (start: number) => {
      let i = start;
      while (i < 34 && c[i] === 0) i++;
      if (i >= 34) {
        out.push({ pair: p, sets: sets.slice() });
        return;
      }
      if (c[i] >= 3) {
        c[i] -= 3;
        sets.push({ type: 'pung', i });
        rec(i);
        sets.pop();
        c[i] += 3;
      }
      if (idxIsSuited(i) && idxRank(i) <= 7 && c[i + 1] > 0 && c[i + 2] > 0) {
        c[i]--; c[i + 1]--; c[i + 2]--;
        sets.push({ type: 'chow', i });
        rec(i);
        sets.pop();
        c[i]++; c[i + 1]++; c[i + 2]++;
      }
    };
    rec(0);
    c[p] += 2;
  }
  return out;
}

export function isStandardWin(counts: number[]): boolean {
  return decompositions(counts).length > 0;
}

export function isSevenPairs(counts: number[]): boolean {
  let pairs = 0;
  for (const n of counts) {
    if (n === 2) pairs++;
    else if (n !== 0) return false;
  }
  return pairs === 7;
}

const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
export function isThirteenOrphans(counts: number[]): boolean {
  let pair = false;
  let total = 0;
  for (let i = 0; i < 34; i++) total += counts[i];
  if (total !== 14) return false;
  for (const o of ORPHANS) {
    if (counts[o] === 0) return false;
    if (counts[o] === 2) pair = true;
    if (counts[o] > 2) return false;
  }
  return pair;
}

// ---------------------------------------------------------------------------
// Shanten: number of tile swaps away from tenpai (0 = ready, -1 = complete).

const shantenCache = new Map<string, number>();

export function standardShanten(counts: number[], meldCount: number): number {
  const key = counts.join('') + meldCount;
  const hit = shantenCache.get(key);
  if (hit !== undefined) return hit;
  const r = standardShantenRaw(counts, meldCount);
  if (shantenCache.size > 50000) shantenCache.clear();
  shantenCache.set(key, r);
  return r;
}

function standardShantenRaw(counts: number[], meldCount: number): number {
  const c = counts.slice();
  let best = 8;
  let total = 0;
  for (const n of c) total += n;
  const rec = (start: number, m: number, t: number, p: number, rem: number) => {
    // optimistic lower bound for this branch
    const tc = Math.min(t, 4 - m);
    const g = 4 - m - tc;
    const lb = 8 - 2 * m - tc - p - 2 * Math.min(g, Math.floor(rem / 2)) - (p === 0 && rem >= 2 ? 1 : 0);
    if (lb >= best) return;
    let i = start;
    while (i < 34 && c[i] === 0) i++;
    if (i >= 34) {
      const s = 8 - 2 * m - tc - p;
      if (s < best) best = s;
      return;
    }
    const suited = idxIsSuited(i);
    const r = idxRank(i);
    if (c[i] >= 3) {
      c[i] -= 3; rec(i, m + 1, t, p, rem - 3); c[i] += 3;
    }
    if (suited && r <= 7 && c[i + 1] > 0 && c[i + 2] > 0) {
      c[i]--; c[i + 1]--; c[i + 2]--;
      rec(i, m + 1, t, p, rem - 3);
      c[i]++; c[i + 1]++; c[i + 2]++;
    }
    if (c[i] >= 2) {
      if (p === 0) { c[i] -= 2; rec(i, m, t, 1, rem - 2); c[i] += 2; }
      if (m + t < 4) { c[i] -= 2; rec(i, m, t + 1, p, rem - 2); c[i] += 2; }
    }
    if (m + t < 4 && suited) {
      if (r <= 8 && c[i + 1] > 0) {
        c[i]--; c[i + 1]--; rec(i, m, t + 1, p, rem - 2); c[i]++; c[i + 1]++;
      }
      if (r <= 7 && c[i + 2] > 0) {
        c[i]--; c[i + 2]--; rec(i, m, t + 1, p, rem - 2); c[i]++; c[i + 2]++;
      }
    }
    // treat as isolated
    c[i]--; rec(i, m, t, p, rem - 1); c[i]++;
  };
  rec(0, meldCount, 0, 0, total);
  return best;
}

export function sevenPairsShanten(counts: number[]): number {
  let pairs = 0;
  let kinds = 0;
  for (const n of counts) {
    if (n >= 2) pairs++;
    if (n >= 1) kinds++;
  }
  return 6 - pairs + Math.max(0, 7 - kinds);
}

export function orphansShanten(counts: number[]): number {
  let unique = 0;
  let pair = 0;
  for (const o of ORPHANS) {
    if (counts[o] > 0) unique++;
    if (counts[o] > 1) pair = 1;
  }
  return 13 - unique - pair;
}

export function shanten(counts: number[], meldCount: number): number {
  let s = standardShanten(counts, meldCount);
  if (meldCount === 0) {
    s = Math.min(s, sevenPairsShanten(counts), orphansShanten(counts));
  }
  return s;
}

/** Kinds (indices) that would reduce shanten if drawn, with number of unseen copies. */
export function ukeire(counts: number[], meldCount: number, visible: number[]): { kinds: number[]; count: number } {
  const base = shanten(counts, meldCount);
  const kinds: number[] = [];
  let count = 0;
  for (let i = 0; i < 34; i++) {
    if (counts[i] >= 4) continue;
    if (!isRelevant(counts, i)) continue;
    counts[i]++;
    const s = shanten(counts, meldCount);
    counts[i]--;
    if (s < base) {
      kinds.push(i);
      count += Math.max(0, 4 - counts[i] - (visible[i] ?? 0));
    }
  }
  return { kinds, count };
}

function isRelevant(c: number[], i: number): boolean {
  if (c[i] > 0) return true;
  if (!idxIsSuited(i)) return false;
  const r = idxRank(i);
  if (r >= 2 && c[i - 1] > 0) return true;
  if (r >= 3 && c[i - 2] > 0) return true;
  if (r <= 8 && c[i + 1] > 0) return true;
  if (r <= 7 && c[i + 2] > 0) return true;
  return false;
}
