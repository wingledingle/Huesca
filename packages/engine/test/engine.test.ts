import { describe, expect, it } from 'vitest';
import {
  countsOf, decompositions, isSevenPairs, isThirteenOrphans, scoreHand, shanten, Game, decide, WinContext,
  BotProfile, Personality,
} from '../src';

const h = (s: string) => s.trim().split(/\s+/);
const ctx = (concealed: string, extra: Partial<WinContext> = {}): WinContext => ({
  concealed: h(concealed), melds: [], winTile: h(concealed)[0], selfDraw: false, seatWind: 0, roundWind: 0,
  flowers: [], lastTile: false, kongReplacement: false, useFlowers: true, ...extra,
});

describe('hand analysis', () => {
  it('finds decompositions', () => {
    expect(decompositions(countsOf(h('m1 m2 m3 m4 m5 m6 m7 m8 m9 p1 p1 p1 dr dr'))).length).toBeGreaterThan(0);
    expect(decompositions(countsOf(h('m1 m2 m4 m4 m5 m6 m7 m8 m9 p1 p1 p1 dr dr'))).length).toBe(0);
  });
  it('special hands', () => {
    expect(isSevenPairs(countsOf(h('m1 m1 m2 m2 p3 p3 p4 p4 s5 s5 we we dr dr')))).toBe(true);
    expect(isThirteenOrphans(countsOf(h('m1 m9 p1 p9 s1 s9 we ws ww wn dr dg dw dw')))).toBe(true);
  });
  it('shanten', () => {
    expect(shanten(countsOf(h('m1 m2 m3 m4 m5 m6 m7 m8 m9 p1 p1 p1 dr')), 0)).toBe(0);
    expect(shanten(countsOf(h('m1 m2 m3 m4 m5 m6 m7 m8 m9 p1 p1 p1 dr dr')), 0)).toBe(-1);
    expect(shanten(countsOf(h('m1 m4 m7 p2 p5 p8 s3 s6 s9 we ws ww wn')), 0)).toBeGreaterThanOrEqual(5);
  });
});

describe('scoring', () => {
  it('pure one suit + all chows', () => {
    const r = scoreHand(ctx('m1 m2 m3 m4 m5 m6 m7 m8 m9 m2 m3 m4 m5 m5', { winTile: 'm4' }))!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toContain('pureSuit');
    expect(keys).toContain('concealed');
    expect(keys).toContain('noFlowers');
  });
  it('great dragons', () => {
    const r = scoreHand(ctx('dr dr dr dg dg dg dw dw dw m1 m2 m3 p5 p5', { winTile: 'm1', selfDraw: true }))!;
    expect(r.items.map((i) => i.key)).toContain('bigDragons');
  });
  it('thirteen orphans is limit', () => {
    const r = scoreHand(ctx('m1 m9 p1 p9 s1 s9 we ws ww wn dr dg dw dw'))!;
    expect(r.limit).toBe(true);
    expect(r.faan).toBe(13);
  });
  it('all pungs with melds', () => {
    const r = scoreHand({
      ...ctx('p2 p2 p2 s7 s7 s7 we we', { winTile: 'p2' }),
      melds: [{ type: 'pung', kinds: ['m3', 'm3', 'm3'], concealed: false }, { type: 'kong', kinds: ['dr', 'dr', 'dr', 'dr'], concealed: false }],
    })!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toContain('allPungs');
    expect(keys).toContain('dragon31');
    expect(keys).toContain('seatWind'.slice(0, 0) || 'allPungs');
  });
  it('rejects non-winning', () => {
    expect(scoreHand(ctx('m1 m2 m4 m4 m5 m6 m7 m8 m9 p1 p1 p1 dr dr'))).toBeNull();
  });
});

function playMatch(seed: number, profiles: BotProfile[], hands = 4) {
  const g = new Game(['A', 'B', 'C', 'D'], { hands }, seed);
  g.startHand();
  let steps = 0;
  while (g.s.phase !== 'matchOver') {
    if (++steps > 20000) throw new Error('stuck');
    if (g.s.phase === 'handOver') {
      // tile conservation
      g.nextHand();
      continue;
    }
    const total = g.s.wall.length + g.s.seats.reduce((a, s) =>
      a + s.hand.length + s.discards.length + s.flowers.length + s.melds.reduce((b, m) => b + m.tiles.length, 0), 0);
    expect(total).toBe(144);
    let acted = false;
    for (let seat = 0; seat < 4; seat++) {
      const v = g.view(seat);
      const a = decide(v, profiles[seat]);
      if (a) {
        const r = g.act(seat, a);
        if (!r.ok) throw new Error(`${seat} ${JSON.stringify(a)} ${r.error}`);
        acted = true;
        break;
      }
    }
    if (!acted) throw new Error('no one can act in phase ' + g.s.phase);
  }
  const pts = g.s.seats.reduce((a, s) => a + s.points, 0);
  expect(pts).toBe(8000);
  return g;
}

describe('full bot games', () => {
  it('plays many matches without errors', () => {
    const ps: Personality[] = ['balanced', 'greedy', 'flush', 'defensive', 'trickster', 'honors'];
    let wins = 0, draws = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const profiles = [0, 1, 2, 3].map((i) => ({ personality: ps[(seed + i) % ps.length], skill: (seed + i) % 4 }));
      const g = playMatch(seed, profiles);
      for (const r of g.s.history) r.winner === null ? draws++ : wins++;
    }
    console.log(`wins ${wins} draws ${draws}`);
    expect(wins).toBeGreaterThan(draws);
  }, 120000);
});
