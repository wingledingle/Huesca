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
    return { grade: 2, text: '', key };
  }
  const dMine = dangerOf(mine.k, v);
  const dBest = dangerOf(best.k, v);
  const why =
    mine.shanten > best.shanten
      ? 'it keeps your hand closer to winning'
      : underThreat(v) && dMine > dBest + 0.4
        ? 'it is safer to throw right now'
        : `it leaves ${best.ukeire} tiles that improve your hand, vs ${mine.ukeire}`;
  if (mine.shanten === best.shanten && gap <= 15) {
    return { grade: 1, text: `${tileNameEn(best.k)} was a little stronger: ${why}.`, better: best.k, key };
  }
  return { grade: 0, text: `${tileNameEn(best.k)} was stronger: ${why}.`, better: best.k, key };
}

/** Grade a response to a claim offer (or a self-draw win / kong option). */
export function gradeCall(v: PlayerView, a: Action): Feedback | null {
  const L = v.legal;
  const key = Math.random();
  const canWin = L.ron || L.tsumo;
  if (canWin) {
    if (a.type === 'ron' || a.type === 'tsumo') return { grade: 2, text: '', key };
    return { grade: 0, text: 'That tile would have won the hand.', key };
  }
  if (!L.pass && !L.selfKongs.length) return null;
  const coach = decide(v, COACH);
  const coachType = coach?.type ?? 'pass';
  if (coachType === a.type) return { grade: 2, text: '', key };
  if (a.type === 'pass') return { grade: 1, text: `Taking it (${coachType}) was a little stronger here.`, key };
  return { grade: 1, text: 'Passing was a little stronger: that claim shows your hand for little gain.', key };
}

// ---------------------------------------------------------------------------- session tracking

/** How often a stronger tile glows: always at first, fading to never as throws match the strongest play. */
export function glowChance(): number {
  const r = getProfile().bohr.recent.slice(-30);
  if (r.length < 10) return 1;
  const acc = r.filter((g) => g === 2).length / r.length;
  return Math.min(1, Math.max(0, (0.85 - acc) * 2.5));
}

export class BohrTracker {
  grades: Grade[] = [];
  rts: number[] = [];
  claimRts: number[] = [];
  dealIns = 0;

  record(f: Feedback | null, rt: number | null, claim: boolean) {
    if (rt !== null && rt > 0 && rt < 60000) (claim ? this.claimRts : this.rts).push(rt);
    if (!f) return;
    this.grades.push(f.grade);
    updateProfile((p) => ({ bohr: { ...p.bohr, recent: [...p.bohr.recent, f.grade].slice(-60) } }));
  }

  dealtIn() {
    this.dealIns++;
  }

  /** save this match; returns the one-line summary */
  finish(): string | null {
    if (!this.grades.length) return null;
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
    const acc = this.grades.filter((g) => g === 2).length / this.grades.length;
    const s: BohrSession = { at: Date.now(), n: this.grades.length, acc, rt: avg(this.rts), claimRt: avg(this.claimRts), dealIns: this.dealIns };
    const prev = getProfile().bohr.sessions.slice(-1)[0];
    updateProfile((p) => ({ bohr: { ...p.bohr, sessions: [...p.bohr.sessions, s].slice(-40) } }));
    const pct = Math.round(acc * 100);
    return `You threw the strongest tile ${pct}% of the time${prev ? ` (last match ${Math.round(prev.acc * 100)}%)` : ''}.`;
  }
}

export const bohrOn = () => getProfile().settings.bohr;
export { idx };
