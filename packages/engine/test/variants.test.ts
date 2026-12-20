import { describe, expect, it } from 'vitest';
import {
  BotProfile, decide, Game, Personality, riichiScore, RiichiWin, sichuanScore, taiwanScore, Tile, VariantId, basePoints,
} from '../src';

let nid = 1000;
const T = (s: string): Tile[] => s.trim().split(/\s+/).map((k) => (k.endsWith('r') ? { id: nid++, k: k.slice(0, 2), red: true } : { id: nid++, k }));

const rw = (hand: string, win: string, extra: Partial<RiichiWin> = {}): RiichiWin => ({
  concealed: T(hand + ' ' + win), melds: [], meldTiles: [], winTile: win, selfDraw: false, seatWind: 1, roundWind: 0,
  riichi: false, doubleRiichi: false, ippatsu: false, haitei: false, rinshan: false, tenhou: false, chiihou: false,
  doraIndicators: [], uraIndicators: [], ...extra,
});

describe('riichi scoring', () => {
  it('pinfu tsumo is 20 fu', () => {
    const r = riichiScore(rw('m2 m3 m4 p3 p4 p5 s6 s7 s8 s2 s3 m9 m9', 's4', { selfDraw: true }))!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toContain('pinfu');
    expect(keys).toContain('tsumo');
    expect(r.fu).toBe(20);
  });
  it('rejects a hand with no yaku', () => {
    // open hand, no yaku possible
    const r = riichiScore({
      ...rw('m2 m3 m4 p7 p8 p9 s1 s1 we we', 's1'),
      melds: [{ type: 'chow', kinds: ['p1', 'p2', 'p3'], concealed: false }],
      meldTiles: T('p1 p2 p3'),
    });
    expect(r).toBeNull();
  });
  it('riichi + dora counted', () => {
    const r = riichiScore(rw('m2 m3 m4 p3 p4 p5r s6 s7 s8 s2 s3 m9 m9', 's4', { riichi: true, doraIndicators: ['m1'] }))!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toEqual(expect.arrayContaining(['riichi', 'pinfu', 'dora', 'aka']));
    expect(r.faan).toBe(4); // riichi, pinfu, dora(m2), red five
  });
  it('mangan and yakuman', () => {
    const chin = riichiScore(rw('p1 p1 p1 p2 p3 p4 p5 p6 p7 p8 p9 p9 p9', 'p5'))!;
    expect(chin.yakuman).toBe(1); // nine gates
    const dsg = riichiScore(rw('dr dr dr dg dg dg dw dw dw m2 m3 m4 p5', 'p5'))!;
    expect(dsg.items.map((i) => i.key)).toContain('daisangen');
    expect(basePoints(dsg)).toBe(8000);
  });
  it('seven pairs is 25 fu', () => {
    const r = riichiScore(rw('m1 m1 p3 p3 p7 p7 s2 s2 s5 s5 we we dr', 'dr'))!;
    expect(r.fu).toBe(25);
    expect(r.items.map((i) => i.key)).toContain('chiitoi');
  });
});

describe('sichuan scoring', () => {
  it('cannot win holding the void suit', () => {
    const w = { concealed: T('m1 m2 m3 m4 m5 m6 m7 m8 m9 p1 p1 p1 s5 s5'), melds: [], winTile: 's5', selfDraw: false, voidSuit: 's', afterKong: false, kongDiscard: false, lastTile: false, heavenly: false, earthly: false };
    expect(sichuanScore(w)).toBeNull();
    expect(sichuanScore({ ...w, voidSuit: 'p', concealed: T('m1 m2 m3 m4 m5 m6 m7 m8 m9 s1 s1 s1 s5 s5') })).not.toBeNull();
  });
  it('dragon seven pairs + pure suit', () => {
    const r = sichuanScore({ concealed: T('m1 m1 m1 m1 m3 m3 m5 m5 m7 m7 m8 m8 m9 m9'), melds: [], winTile: 'm9', selfDraw: false, voidSuit: 'p', afterKong: false, kongDiscard: false, lastTile: false, heavenly: false, earthly: false })!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toContain('dragon7');
    expect(keys).toContain('pure');
    expect(r.faan).toBe(5);
  });
});

describe('taiwan scoring', () => {
  it('scores a 17-tile hand', () => {
    const r = taiwanScore({ concealed: T('m1 m2 m3 m4 m5 m6 p2 p3 p4 s7 s8 s9 dr dr dr we we'), melds: [], winTile: 'we', selfDraw: true, seatWind: 0, roundWind: 0, flowers: [], lastTile: false, afterKong: false, heavenly: false, earthly: false, waitCount: 1 })!;
    const keys = r.items.map((i) => i.key);
    expect(keys).toEqual(expect.arrayContaining(['closedSelf', 'single']));
    expect(r.unit).toBe('tai');
  });
});

function playMatch(variant: VariantId, seed: number, profiles: BotProfile[]) {
  const g = new Game(['A', 'B', 'C', 'D'], { variant, hands: variant === 'riichi' ? 2 : 3 }, seed);
  g.startHand();
  const total0 = g.s.seats.reduce((a, s) => a + s.points, 0);
  let steps = 0;
  while (g.s.phase !== 'matchOver') {
    if (++steps > 30000) throw new Error('stuck');
    if (g.s.phase === 'handOver') { g.nextHand(); continue; }
    const tiles = g.s.wall.length + g.s.indicators.length + g.s.seats.reduce((a, s) =>
      a + s.hand.length + s.discards.length + s.flowers.length + s.melds.reduce((b, m) => b + m.tiles.length, 0), 0);
    expect(tiles).toBe(variant === 'sichuan' ? 108 : variant === 'riichi' ? 136 : 144);
    const pts = g.s.seats.reduce((a, s) => a + s.points, 0) + g.s.riichiSticks * 1000;
    expect(pts).toBe(total0);
    let acted = false;
    for (let seat = 0; seat < 4; seat++) {
      const a = decide(g.view(seat), profiles[seat]);
      if (a) {
        const r = g.act(seat, a);
        if (!r.ok) throw new Error(`${variant} seat ${seat} ${JSON.stringify(a)} ${r.error}`);
        acted = true;
        break;
      }
    }
    if (!acted) throw new Error('no one can act in phase ' + g.s.phase);
  }
  return g;
}

describe('full bot games per variant', () => {
  const ps: Personality[] = ['balanced', 'greedy', 'flush', 'defensive', 'trickster', 'honors'];
  for (const variant of ['riichi', 'sichuan', 'taiwan', 'hk'] as VariantId[]) {
    it(`${variant}: plays matches cleanly`, () => {
      let wins = 0, hands = 0;
      const keys = new Set<string>();
      for (let seed = 1; seed <= 8; seed++) {
        const profiles = [0, 1, 2, 3].map((i) => ({ personality: ps[(seed + i) % ps.length], skill: (seed + i) % 4 }));
        const g = playMatch(variant, seed * 31 + 7, profiles);
        for (const r of g.s.history) {
          hands++;
          wins += r.wins.length;
          for (const w of r.wins) for (const i of w.score.items) keys.add(i.key);
        }
      }
      expect(hands).toBeGreaterThan(0);
      expect(wins).toBeGreaterThan(hands * 0.4);
      if (variant === 'riichi') expect([...keys].some((k) => k === 'riichi')).toBe(true);
    }, 180000);
  }
});
