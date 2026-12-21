// Bohr mode: grade every decision instantly, time reactions, and fade the aids as the player improves.
import {
  Action, BotProfile, danger, decide, evaluateDiscards, handCounts, idx, PlayerView, threats, TileKind, tileNameEn, visibleCounts,
} from '@pm/engine';
import { BohrSession, getProfile, updateProfile } from './store';

const COACH: BotProfile = { personality: 'balanced', skill: 3 };

export type Grade = 0 | 1 | 2;

export interface Feedback {
  grade: Grade;
  text: string;
  /** suggested tile, shown on a mistake */
  better?: TileKind;
  key: number;
}

/** Unseen copies of each tile kind from this player's point of view. */
export function unseen(v: PlayerView): number[] {
  const vis = visibleCounts(v);
  const mine = handCounts(v.seats[v.you].hand ?? []);
  return vis.map((n, i) => Math.max(0, 4 - n - mine[i]));
}

/** Is any opponent threatening enough that discards should be checked for danger? */
export const underThreat = (v: PlayerView) => threats(v).some((t) => t >= 1.5);

export function dangerOf(k: TileKind, v: PlayerView): number {
  return danger(k, v, visibleCounts(v));
}

/** Grade a discard against the coach's best choice. Returns null when there was no real choice. */
export function gradeDiscard(v: PlayerView, tileId: number): Feedback | null {
  const evals = evaluateDiscards(v, COACH, { noise: false });
  if (evals.length <= 1) return null;
  const hand = v.seats[v.you].hand ?? [];
  const t = hand.find((x) => x.id === tileId);
  if (!t) return null;
  const mine = evals.find((e) => e.k === t.k);
  const best = evals[0];
  if (!mine) return null;
  const gap = best.score - mine.score;
  const key = Math.random();
  if (mine.k === best.k || gap <= 3) {
    return { grade: 2, text: best.shanten <= 0 ? 'Best play. You stay ready.' : `Best play: ${mine.ukeire} live outs.`, key };
  }
  const dMine = dangerOf(mine.k, v);
  const dBest = dangerOf(best.k, v);
  const why =
    mine.shanten > best.shanten
      ? 'it took you further from ready'
      : underThreat(v) && dMine > dBest + 0.4
        ? 'it was dangerous to throw'
        : `it keeps ${best.ukeire} live outs vs your ${mine.ukeire}`;
  if (mine.shanten === best.shanten && gap <= 15) {
    return { grade: 1, text: `Close. ${tileNameEn(best.k)} was better: ${why}.`, better: best.k, key };
  }
  return { grade: 0, text: `Mistake. Throw ${tileNameEn(best.k)}: ${why}.`, better: best.k, key };
}

/** Grade a response to a claim offer (or a self-draw win / kong option). */
export function gradeCall(v: PlayerView, a: Action): Feedback | null {
  const L = v.legal;
  const key = Math.random();
  const canWin = L.ron || L.tsumo;
  if (canWin) {
    if (a.type === 'ron' || a.type === 'tsumo') return { grade: 2, text: 'Took the win.', key };
    return { grade: 0, text: 'You passed on a winning tile.', key };
  }
  if (!L.pass && !L.selfKongs.length) return null;
  const coach = decide(v, COACH);
  const coachType = coach?.type ?? 'pass';
  if (coachType === a.type) return { grade: 2, text: a.type === 'pass' ? 'Right to pass.' : `Good ${a.type}.`, key };
  if (a.type === 'pass') return { grade: 1, text: `Claiming (${coachType}) was slightly better here.`, key };
  return { grade: 1, text: 'Passing was better: the claim exposes your hand for little gain.', key };
}

// ---------------------------------------------------------------------------- session tracking

export class BohrTracker {
  grades: Grade[] = [];
  rts: number[] = [];
  claimRts: number[] = [];
  dealIns = 0;
  /** per hand, for the end-of-hand summary */
  hand = { best: 0, n: 0, rt: [] as number[], dealIn: 0 };

  record(f: Feedback | null, rt: number | null, claim: boolean) {
    if (rt !== null && rt > 0 && rt < 60000) (claim ? this.claimRts : this.rts).push(rt), claim || this.hand.rt.push(rt);
    if (!f) return;
    this.grades.push(f.grade);
    this.hand.n++;
    if (f.grade === 2) this.hand.best++;
    updateProfile((p) => {
      const recent = [...p.bohr.recent, f.grade].slice(-60);
      let level = p.bohr.level;
      const window = recent.slice(-30);
      const acc = window.filter((g) => g === 2).length / window.length;
      let out = recent;
      if (window.length >= 30 && acc >= 0.72 && level < 2) { level++; out = []; }
      else if (window.length >= 20 && acc < 0.45 && level > 0) { level--; out = []; }
      return { bohr: { ...p.bohr, recent: out, level } };
    });
  }

  dealtIn() {
    this.dealIns++;
    this.hand.dealIn++;
  }

  resetHand() {
    this.hand = { best: 0, n: 0, rt: [], dealIn: 0 };
  }

  /** save this match as a session */
  finish() {
    if (!this.grades.length) return;
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
    const s: BohrSession = {
      at: Date.now(),
      n: this.grades.length,
      acc: this.grades.filter((g) => g === 2).length / this.grades.length,
      rt: avg(this.rts),
      claimRt: avg(this.claimRts),
      dealIns: this.dealIns,
    };
    updateProfile((p) => ({ bohr: { ...p.bohr, sessions: [...p.bohr.sessions, s].slice(-40) } }));
  }
}

export const bohrOn = () => getProfile().settings.bohr;
export const LEVEL_NAME = ['Full aids', 'Flashes only', 'Bare table'];
export const LEVEL_DESC = [
  'Live-tile counts, danger edges and instant feedback with explanations.',
  'Counts and danger edges are gone. You still get an instant grade on every move.',
  'No aids at all. You see how you did only at the end of each hand.',
];
export { idx };
