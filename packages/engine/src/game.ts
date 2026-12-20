// Authoritative mahjong game state machine for all supported variants.
// Pure logic: no timers, no I/O. Controllers drive it via act() and query views.
import { shanten, waitsOf } from './hand';
import { basePoints, riichiScore, roundUp100 } from './riichi';
import { faanValue, MeldInfo, scoreHand, ScoreResult } from './scoring';
import { SICHUAN_CAP, sichuanScore, sichuanValue, SICHUAN_UNIT } from './sichuan';
import { taiwanScore, taiwanValue } from './taiwan';
import {
  buildTileSet, compareTiles, doraFrom, idx, isBonus, isSuited, KINDS, rankOf, sortTiles, Tile, TileKind, windKind,
} from './tiles';
import { VariantDef, VariantId, variantOf } from './variants';

export interface Rules {
  variant: VariantId;
  /** number of hands (or dealer rotations for Riichi) in the match */
  hands: number;
  /** minimum score (faan/tai) required to declare a win */
  minFaan: number;
  /** play with flower & season bonus tiles (HK / Taiwan) */
  flowers: boolean;
  startPoints: number;
}

export const DEFAULT_RULES: Rules = { variant: 'hk', hands: 4, minFaan: 1, flowers: true, startPoints: 2000 };

export function rulesFor(variant: VariantId, over: Partial<Rules> = {}): Rules {
  const v = variantOf(variant);
  return { variant: v.id, flowers: v.flowers, ...v.defaults, ...over, ...(v.flowers ? {} : { flowers: false }) } as Rules;
}

export interface Meld {
  type: 'chow' | 'pung' | 'kong';
  tiles: Tile[];
  concealed: boolean;
  from: number | null;
  claimedId?: number;
}

export interface SeatState {
  name: string;
  hand: Tile[];
  melds: Meld[];
  discards: Tile[];
  /** every kind this seat has discarded this hand, including claimed ones (for furiten) */
  discardKinds: TileKind[];
  flowers: Tile[];
  points: number;
  riichi: { tileId: number; double: boolean } | null;
  ippatsu: boolean;
  furitenTemp: boolean;
  furitenPerm: boolean;
  voidSuit: string | null;
  won: boolean;
}

export type Phase = 'void' | 'turn' | 'claim' | 'handOver' | 'matchOver';

export type Action =
  | { type: 'discard'; tileId: number }
  | { type: 'riichi'; tileId: number }
  | { type: 'tsumo' }
  | { type: 'selfKong'; kind: TileKind }
  | { type: 'ron' }
  | { type: 'pung' }
  | { type: 'kong' }
  | { type: 'chow'; kinds: TileKind[] }
  | { type: 'void'; suit: string }
  | { type: 'pass' };

export interface Legal {
  discard: boolean;
  /** if set, only these tiles may be discarded */
  discardable: number[] | null;
  /** tiles whose discard leaves the hand ready, allowing a riichi declaration */
  riichi: number[];
  tsumo: boolean;
  selfKongs: TileKind[];
  ron: boolean;
  pung: boolean;
  kong: boolean;
  chows: TileKind[][];
  pass: boolean;
  chooseVoid: boolean;
}

export interface WinRecord {
  seat: number;
  from: number | null;
  winTile: TileKind | null;
  score: ScoreResult;
  delta: number[];
}

export interface HandResult {
  wins: WinRecord[];
  // first win, for convenience (null winner = exhaustive draw)
  winner: number | null;
  from: number | null;
  winTile: TileKind | null;
  score: ScoreResult | null;
  /** total point change this hand, including kong and draw payments */
  delta: number[];
  hands: Tile[][];
  melds: Meld[][];
  flowers: Tile[][];
  /** on an exhaustive draw: who was ready */
  tenpai: boolean[] | null;
  drawDelta: number[] | null;
  kongDelta: number[];
}

export type GameEvent =
  | { t: 'deal'; hand: number }
  | { t: 'draw'; seat: number }
  | { t: 'flower'; seat: number; tile: Tile }
  | { t: 'discard'; seat: number; tile: Tile }
  | { t: 'riichi'; seat: number }
  | { t: 'claim'; seat: number; kind: 'pung' | 'kong' | 'chow'; from: number }
  | { t: 'selfKong'; seat: number; kind: TileKind; added: boolean }
  | { t: 'void'; seat: number; suit: string }
  | { t: 'kongPay'; seat: number; delta: number[] }
  | { t: 'win'; seat: number; selfDraw: boolean; from: number | null }
  | { t: 'exhausted' }
  | { t: 'matchOver' };

export interface GameSnapshot {
  rules: Rules;
  seats: SeatState[];
  handNo: number;
  rotations: number;
  dealer: number;
  turn: number;
  phase: Phase;
  wall: Tile[];
  indicators: Tile[];
  doraRevealed: number;
  riichiSticks: number;
  honba: number;
  drawnTileId: number | null;
  lastDiscard: { seat: number; tile: Tile } | null;
  claimOptions: (Legal | null)[];
  claimResponses: (Action | null)[];
  afterKong: boolean;
  /** seat that kongs and then discards: a win on that discard is 杠上炮 */
  kongDiscarder: number | null;
  firstGoAround: boolean;
  wins: WinRecord[];
  kongDelta: number[];
  result: HandResult | null;
  history: HandResult[];
  seed: number;
  eventSeq: number;
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EMPTY_LEGAL: Legal = {
  discard: false, discardable: null, riichi: [], tsumo: false, selfKongs: [], ron: false, pung: false, kong: false, chows: [], pass: false, chooseVoid: false,
};

const kindsCount = (tiles: Tile[]) => {
  const c = new Array(34).fill(0);
  for (const t of tiles) if (!isBonus(t.k)) c[idx(t.k)]++;
  return c;
};

export class Game {
  s: GameSnapshot;
  v: VariantDef;
  events: { seq: number; e: GameEvent }[] = [];
  private rng: () => number;

  constructor(names: string[], rules: Partial<Rules> = {}, seed = Date.now() & 0xffffffff) {
    const r = rulesFor(rules.variant ?? 'hk', rules);
    this.v = variantOf(r.variant);
    this.rng = mulberry32(seed);
    this.s = {
      rules: r,
      seats: names.map((name) => this.freshSeat(name, r.startPoints)),
      handNo: 0, rotations: 0, dealer: 0, turn: 0, phase: 'handOver',
      wall: [], indicators: [], doraRevealed: 0, riichiSticks: 0, honba: 0,
      drawnTileId: null, lastDiscard: null,
      claimOptions: [null, null, null, null], claimResponses: [null, null, null, null],
      afterKong: false, kongDiscarder: null, firstGoAround: true,
      wins: [], kongDelta: [0, 0, 0, 0], result: null, history: [], seed, eventSeq: 0,
    };
  }

  private freshSeat(name: string, points: number): SeatState {
    return {
      name, hand: [], melds: [], discards: [], discardKinds: [], flowers: [], points,
      riichi: null, ippatsu: false, furitenTemp: false, furitenPerm: false, voidSuit: null, won: false,
    };
  }

  private emit(e: GameEvent) {
    this.events.push({ seq: ++this.s.eventSeq, e });
    if (this.events.length > 300) this.events.splice(0, this.events.length - 300);
  }

  eventsSince(since: number) {
    return this.events.filter((x) => x.seq > since);
  }

  get roundWind() {
    return Math.floor(this.s.rotations / 4) % 4;
  }

  seatWind(seat: number) {
    return (seat - this.s.dealer + 4) % 4;
  }

  /** tiles that can still be drawn */
  get liveTiles() {
    return Math.max(0, this.s.wall.length - this.v.reserve);
  }

  private active(seat: number) {
    return !this.s.seats[seat].won;
  }

  private nextActive(seat: number) {
    for (let d = 1; d <= 4; d++) {
      const n = (seat + d) % 4;
      if (this.active(n)) return n;
    }
    return seat;
  }

  // -------------------------------------------------------------------------
  // Hand lifecycle

  startHand() {
    const s = this.s;
    if (s.phase === 'matchOver') return;
    const v = this.v;
    const tiles = buildTileSet({ ...v.tiles, bonus: v.flowers && s.rules.flowers });
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    s.indicators = v.indicators ? tiles.splice(tiles.length - v.indicators, v.indicators) : [];
    s.doraRevealed = v.indicators ? 1 : 0;
    s.wall = tiles;
    s.seats = s.seats.map((x) => ({ ...this.freshSeat(x.name, x.points) }));
    s.result = null;
    s.wins = [];
    s.kongDelta = [0, 0, 0, 0];
    s.lastDiscard = null;
    s.afterKong = false;
    s.kongDiscarder = null;
    s.firstGoAround = true;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    this.emit({ t: 'deal', hand: s.handNo });
    for (let r = 0; r < v.handSize; r++) {
      for (let k = 0; k < 4; k++) s.seats[(s.dealer + k) % 4].hand.push(s.wall.shift()!);
    }
    for (let k = 0; k < 4; k++) this.replaceFlowers((s.dealer + k) % 4);
    for (const seat of s.seats) seat.hand = sortTiles(seat.hand);
    s.turn = s.dealer;
    this.draw(s.dealer, false);
    if (v.voidSuit && s.phase === 'turn') s.phase = 'void';
  }

  private replaceFlowers(seat: number) {
    const st = this.s.seats[seat];
    let guard = 0;
    while (guard++ < 20) {
      const f = st.hand.find((t) => isBonus(t.k));
      if (!f) break;
      st.hand = st.hand.filter((t) => t !== f);
      st.flowers.push(f);
      this.emit({ t: 'flower', seat, tile: f });
      if (this.s.wall.length === 0) break;
      st.hand.push(this.s.wall.pop()!);
    }
  }

  private draw(seat: number, fromBack: boolean) {
    const s = this.s;
    if (this.liveTiles === 0 && !fromBack) {
      this.endExhausted();
      return;
    }
    if (s.wall.length === 0) {
      this.endExhausted();
      return;
    }
    const st = s.seats[seat];
    let tile = fromBack ? s.wall.pop()! : s.wall.shift()!;
    while (isBonus(tile.k)) {
      st.flowers.push(tile);
      this.emit({ t: 'flower', seat, tile });
      if (s.wall.length === 0) {
        this.endExhausted();
        return;
      }
      tile = s.wall.pop()!;
    }
    st.hand.push(tile);
    s.turn = seat;
    s.drawnTileId = tile.id;
    s.phase = 'turn';
    s.lastDiscard = null;
    this.emit({ t: 'draw', seat });
  }

  // -------------------------------------------------------------------------
  // Win evaluation

  /** Score a win for `seat`. `extra` is a claimed discard (null for self-draw). Null = not a legal win. */
  evaluateWin(seat: number, extra: Tile | null, opts: { robbingKong?: boolean } = {}): ScoreResult | null {
    const s = this.s;
    const st = s.seats[seat];
    const selfDraw = !extra;
    const concealed = extra ? [...st.hand, extra] : st.hand;
    const winTile = extra ?? st.hand.find((t) => t.id === s.drawnTileId) ?? st.hand[st.hand.length - 1];
    if (!winTile) return null;
    const meldInfos: MeldInfo[] = st.melds.map((m) => ({ type: m.type, kinds: m.tiles.map((t) => t.k), concealed: m.concealed }));
    if (concealed.length + st.melds.length * 3 !== this.v.handSize + 1) return null;
    // quick shape check
    if (shanten(kindsCount(concealed), st.melds.length, this.v.shape) !== -1) return null;
    const isDealer = seat === s.dealer;
    const noCalls = s.seats.every((x) => x.melds.every((m) => m.concealed));
    const heavenly = selfDraw && s.firstGoAround && isDealer && st.discards.length === 0 && noCalls;
    const earthly = s.firstGoAround && !isDealer && st.discards.length === 0 && noCalls &&
      (selfDraw || (s.lastDiscard?.seat === s.dealer && s.seats[s.dealer].discards.length === 1));
    const lastTile = this.liveTiles === 0;
    const flowers = st.flowers.map((t) => t.k);
    const seatWind = this.seatWind(seat);
    const roundWind = this.roundWind;
    let score: ScoreResult | null = null;
    switch (this.v.id) {
      case 'hk':
        score = scoreHand({
          concealed: concealed.map((t) => t.k), melds: meldInfos, winTile: winTile.k, selfDraw, seatWind, roundWind, flowers,
          lastTile, kongReplacement: selfDraw && s.afterKong, robbingKong: opts.robbingKong, heavenly, earthly,
          useFlowers: s.rules.flowers,
        });
        if (score) score.unit = 'faan';
        break;
      case 'riichi': {
        const riichiOn = !!st.riichi;
        score = riichiScore({
          concealed, melds: meldInfos, meldTiles: st.melds.flatMap((m) => m.tiles), winTile: winTile.k, selfDraw, seatWind, roundWind,
          riichi: riichiOn, doubleRiichi: !!st.riichi?.double, ippatsu: riichiOn && st.ippatsu, haitei: lastTile,
          rinshan: selfDraw && s.afterKong, chankan: opts.robbingKong, tenhou: heavenly, chiihou: earthly && selfDraw,
          doraIndicators: s.indicators.slice(0, s.doraRevealed).map((t) => t.k),
          uraIndicators: s.indicators.slice(5, 5 + s.doraRevealed).map((t) => t.k),
        });
        break;
      }
      case 'sichuan':
        score = sichuanScore({
          concealed, melds: meldInfos, winTile: winTile.k, selfDraw, voidSuit: st.voidSuit,
          afterKong: s.afterKong, kongDiscard: !selfDraw && s.kongDiscarder === s.lastDiscard?.seat, robbingKong: opts.robbingKong,
          lastTile, heavenly, earthly,
        });
        break;
      case 'taiwan': {
        const before = selfDraw ? concealed.filter((t) => t !== winTile) : st.hand;
        const waits = waitsOf(kindsCount(before), st.melds.length, this.v.shape).length;
        score = taiwanScore({
          concealed, melds: meldInfos, winTile: winTile.k, selfDraw, seatWind, roundWind, flowers, lastTile,
          afterKong: selfDraw && s.afterKong, robbingKong: opts.robbingKong, heavenly, earthly, waitCount: waits,
        });
        break;
      }
    }
    if (!score) return null;
    if (score.faan < s.rules.minFaan && this.v.id !== 'riichi') return null;
    return score;
  }

  /** Kinds that would complete this seat's hand right now (shape only). */
  waitsFor(seat: number, without?: number): TileKind[] {
    const st = this.s.seats[seat];
    const tiles = without !== undefined ? st.hand.filter((t) => t.id !== without) : st.hand;
    if ((tiles.length + st.melds.length * 3) !== this.v.handSize) return [];
    return waitsOf(kindsCount(tiles), st.melds.length, this.v.shape).map((i) => KINDS[i]);
  }

  private isFuriten(seat: number) {
    const st = this.s.seats[seat];
    if (!this.v.riichi) return false;
    if (st.furitenTemp || st.furitenPerm) return true;
    const waits = this.waitsFor(seat);
    return waits.some((k) => st.discardKinds.includes(k));
  }

  // -------------------------------------------------------------------------
  // Legal actions

  legal(seat: number): Legal {
    const s = this.s;
    const st = s.seats[seat];
    if (s.phase === 'void') {
      return st.voidSuit ? EMPTY_LEGAL : { ...EMPTY_LEGAL, chooseVoid: true };
    }
    if (s.phase === 'turn' && s.turn === seat) {
      const hasDrawn = s.drawnTileId !== null;
      let discardable: number[] | null = null;
      if (st.riichi && hasDrawn) discardable = [s.drawnTileId!];
      else if (st.voidSuit && st.hand.some((t) => t.k[0] === st.voidSuit)) discardable = st.hand.filter((t) => t.k[0] === st.voidSuit).map((t) => t.id);
      return {
        ...EMPTY_LEGAL,
        discard: true,
        discardable,
        riichi: this.riichiOptions(seat),
        tsumo: hasDrawn && !!this.evaluateWin(seat, null),
        selfKongs: this.liveTiles > 0 && !st.riichi ? this.selfKongOptions(seat) : [],
      };
    }
    if (s.phase === 'claim') {
      const o = s.claimOptions[seat];
      if (o && !s.claimResponses[seat]) return o;
    }
    return EMPTY_LEGAL;
  }

  private riichiOptions(seat: number): number[] {
    const s = this.s;
    const st = s.seats[seat];
    if (!this.v.riichi || st.riichi || s.drawnTileId === null) return [];
    if (st.melds.some((m) => !m.concealed)) return [];
    if (st.points < 1000 || this.liveTiles < 4) return [];
    const out: number[] = [];
    const seen = new Set<string>();
    for (const t of st.hand) {
      if (seen.has(t.k)) {
        const prev = out.find((id) => st.hand.find((x) => x.id === id)?.k === t.k);
        if (prev !== undefined) out.push(t.id);
        continue;
      }
      seen.add(t.k);
      if (this.waitsFor(seat, t.id).length) out.push(t.id);
    }
    return out;
  }

  private selfKongOptions(seat: number): TileKind[] {
    const st = this.s.seats[seat];
    const out: TileKind[] = [];
    const cnt: Record<string, number> = {};
    for (const t of st.hand) cnt[t.k] = (cnt[t.k] ?? 0) + 1;
    for (const k in cnt) if (cnt[k] === 4 && k[0] !== st.voidSuit) out.push(k);
    for (const m of st.melds) if (m.type === 'pung' && cnt[m.tiles[0].k]) out.push(m.tiles[0].k);
    return out;
  }

  private computeClaimOptions(discarder: number, tile: Tile) {
    const s = this.s;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    let any = false;
    for (let seat = 0; seat < 4; seat++) {
      if (seat === discarder || !this.active(seat)) continue;
      const st = s.seats[seat];
      const same = st.hand.filter((t) => t.k === tile.k).length;
      const ron = !this.isFuriten(seat) && !!this.evaluateWin(seat, tile);
      const canCall = this.liveTiles > 0 && !st.riichi && tile.k[0] !== st.voidSuit;
      const pung = canCall && same >= 2;
      const kong = canCall && same >= 3;
      const chows: TileKind[][] = [];
      if (canCall && this.v.allowChow && seat === this.nextActive(discarder) && isSuited(tile.k)) {
        const r = rankOf(tile.k);
        const su = tile.k[0];
        const has = (n: number) => n >= 1 && n <= 9 && st.hand.some((t) => t.k === `${su}${n}`);
        for (const start of [r - 2, r - 1, r]) {
          if (start < 1 || start + 2 > 9) continue;
          const need = [start, start + 1, start + 2].filter((n) => n !== r);
          if (need.every(has)) chows.push([start, start + 1, start + 2].map((n) => `${su}${n}`));
        }
      }
      if (ron || pung || kong || chows.length) {
        s.claimOptions[seat] = { ...EMPTY_LEGAL, ron, pung, kong, chows, pass: true };
        any = true;
      }
    }
    return any;
  }

  // -------------------------------------------------------------------------
  // Actions

  act(seat: number, a: Action): { ok: boolean; error?: string } {
    const s = this.s;
    if (s.phase === 'void') {
      if (a.type !== 'void' || !['m', 'p', 's'].includes(a.suit)) return { ok: false, error: 'choose a suit to void' };
      if (s.seats[seat].voidSuit) return { ok: false, error: 'already chosen' };
      s.seats[seat].voidSuit = a.suit;
      this.emit({ t: 'void', seat, suit: a.suit });
      if (s.seats.every((x) => x.voidSuit)) s.phase = 'turn';
      return { ok: true };
    }
    if (s.phase === 'turn') {
      if (seat !== s.turn) return { ok: false, error: 'not your turn' };
      return this.actTurn(seat, a);
    }
    if (s.phase === 'claim') {
      const o = s.claimOptions[seat];
      if (!o || s.claimResponses[seat]) return { ok: false, error: 'no claim pending' };
      if (a.type === 'ron' && !o.ron) return { ok: false, error: 'cannot win' };
      if (a.type === 'pung' && !o.pung) return { ok: false, error: 'cannot pung' };
      if (a.type === 'kong' && !o.kong) return { ok: false, error: 'cannot kong' };
      if (a.type === 'chow' && !o.chows.some((c) => c.join() === a.kinds.join())) return { ok: false, error: 'cannot chow' };
      if (!['ron', 'pung', 'kong', 'chow', 'pass'].includes(a.type)) return { ok: false, error: 'bad action' };
      if (a.type !== 'ron' && o.ron) {
        // passing up a win: furiten in Riichi
        const st = s.seats[seat];
        if (st.riichi) st.furitenPerm = true;
        else st.furitenTemp = true;
      }
      s.claimResponses[seat] = a;
      this.tryResolveClaims();
      return { ok: true };
    }
    return { ok: false, error: 'not accepting actions' };
  }

  private actTurn(seat: number, a: Action): { ok: boolean; error?: string } {
    const s = this.s;
    const st = s.seats[seat];
    const legal = this.legal(seat);
    switch (a.type) {
      case 'riichi': {
        if (!legal.riichi.includes(a.tileId)) return { ok: false, error: 'cannot declare riichi with that tile' };
        st.riichi = { tileId: a.tileId, double: s.firstGoAround && st.discards.length === 0 && s.seats.every((x) => x.melds.length === 0) };
        st.ippatsu = true;
        st.points -= 1000;
        s.riichiSticks++;
        this.emit({ t: 'riichi', seat });
        return this.discard(seat, a.tileId);
      }
      case 'discard': {
        if (legal.discardable && !legal.discardable.includes(a.tileId)) return { ok: false, error: 'you must discard another tile' };
        return this.discard(seat, a.tileId);
      }
      case 'tsumo': {
        if (!legal.tsumo) return { ok: false, error: 'not a winning hand' };
        const score = this.evaluateWin(seat, null)!;
        const winTile = st.hand.find((t) => t.id === s.drawnTileId)?.k ?? null;
        this.recordWin(seat, null, winTile, score);
        this.afterWins([seat], seat);
        return { ok: true };
      }
      case 'selfKong': {
        if (!legal.selfKongs.includes(a.kind)) return { ok: false, error: 'cannot kong' };
        const pung = st.melds.find((m) => m.type === 'pung' && m.tiles[0].k === a.kind);
        let added = false;
        if (pung) {
          const t = st.hand.find((x) => x.k === a.kind)!;
          st.hand = st.hand.filter((x) => x !== t);
          pung.type = 'kong';
          pung.tiles.push(t);
          added = true;
        } else {
          const four = st.hand.filter((x) => x.k === a.kind);
          st.hand = st.hand.filter((x) => x.k !== a.kind);
          st.melds.push({ type: 'kong', tiles: four, concealed: true, from: null });
        }
        this.emit({ t: 'selfKong', seat, kind: a.kind, added });
        this.kongPayment(seat, added ? 'added' : 'concealed', null);
        this.afterKongDeclared(seat);
        return { ok: true };
      }
      default:
        return { ok: false, error: 'bad action for turn' };
    }
  }

  private afterKongDeclared(seat: number) {
    const s = this.s;
    const st = s.seats[seat];
    st.hand = sortTiles(st.hand);
    s.firstGoAround = false;
    for (const x of s.seats) x.ippatsu = false;
    if (this.v.indicators && s.doraRevealed < 5) s.doraRevealed++;
    s.afterKong = true;
    s.kongDiscarder = seat;
    this.draw(seat, true);
    if (s.phase === 'turn') s.afterKong = true;
  }

  private discard(seat: number, tileId: number): { ok: boolean; error?: string } {
    const s = this.s;
    const st = s.seats[seat];
    const tile = st.hand.find((t) => t.id === tileId);
    if (!tile) return { ok: false, error: 'tile not in hand' };
    st.hand = sortTiles(st.hand.filter((t) => t !== tile));
    st.discards.push(tile);
    st.discardKinds.push(tile.k);
    st.furitenTemp = false;
    if (st.riichi && st.riichi.tileId !== tile.id) st.ippatsu = false;
    if (!s.afterKong) s.kongDiscarder = null;
    s.drawnTileId = null;
    s.afterKong = false;
    s.lastDiscard = { seat, tile };
    this.emit({ t: 'discard', seat, tile });
    if (seat === (s.dealer + 3) % 4) s.firstGoAround = false;
    if (this.computeClaimOptions(seat, tile)) {
      s.phase = 'claim';
    } else {
      s.kongDiscarder = null;
      this.draw(this.nextActive(seat), false);
    }
    return { ok: true };
  }

  private tryResolveClaims() {
    const s = this.s;
    const pending = s.claimOptions.some((o, i) => o && !s.claimResponses[i]);
    const ld = s.lastDiscard!;
    const order = [1, 2, 3].map((d) => (ld.seat + d) % 4);
    const winners = order.filter((i) => s.claimResponses[i]?.type === 'ron');
    if (this.v.multiRon) {
      if (pending) return;
      if (winners.length) return this.resolveRon(winners);
    } else if (winners.length) {
      const first = winners[0];
      const nearerUndecided = order.slice(0, order.indexOf(first)).some((i) => s.claimOptions[i]?.ron && !s.claimResponses[i]);
      if (!nearerUndecided) return this.resolveRon([first]);
    }
    if (pending) return;
    for (const i of order) {
      const r = s.claimResponses[i];
      if (r && (r.type === 'pung' || r.type === 'kong')) return this.resolveMeldClaim(i, r);
    }
    for (const i of order) {
      const r = s.claimResponses[i];
      if (r && r.type === 'chow') return this.resolveMeldClaim(i, r);
    }
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    s.kongDiscarder = null;
    this.draw(this.nextActive(ld.seat), false);
  }

  private resolveRon(seats: number[]) {
    const s = this.s;
    const ld = s.lastDiscard!;
    const scores = seats.map((seat) => this.evaluateWin(seat, ld.tile)!);
    s.seats[ld.seat].discards = s.seats[ld.seat].discards.filter((t) => t !== ld.tile);
    seats.forEach((seat, j) => {
      s.seats[seat].hand = sortTiles([...s.seats[seat].hand, ld.tile]);
      this.recordWin(seat, ld.seat, ld.tile.k, scores[j]);
    });
    this.afterWins(seats, seats[seats.length - 1]);
  }

  private resolveMeldClaim(seat: number, a: Action) {
    const s = this.s;
    const ld = s.lastDiscard!;
    const st = s.seats[seat];
    s.seats[ld.seat].discards = s.seats[ld.seat].discards.filter((t) => t !== ld.tile);
    let take: Tile[] = [];
    let type: Meld['type'];
    if (a.type === 'chow') {
      type = 'chow';
      const need = [...a.kinds];
      need.splice(need.indexOf(ld.tile.k), 1);
      for (const k of need) take.push(st.hand.find((x) => x.k === k && !take.includes(x))!);
    } else {
      type = a.type === 'kong' ? 'kong' : 'pung';
      take = st.hand.filter((x) => x.k === ld.tile.k).slice(0, type === 'kong' ? 3 : 2);
    }
    st.hand = st.hand.filter((x) => !take.includes(x));
    st.melds.push({ type, tiles: [...take, ld.tile].sort(compareTiles), concealed: false, from: ld.seat, claimedId: ld.tile.id });
    this.emit({ t: 'claim', seat, kind: type, from: ld.seat });
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    s.firstGoAround = false;
    for (const x of s.seats) x.ippatsu = false;
    s.lastDiscard = null;
    s.kongDiscarder = null;
    s.turn = seat;
    if (type === 'kong') {
      this.kongPayment(seat, 'exposed', ld.seat);
      this.afterKongDeclared(seat);
    } else {
      s.drawnTileId = null;
      s.phase = 'turn';
    }
  }

  // -------------------------------------------------------------------------
  // Payments

  private applyDelta(d: number[]) {
    for (let i = 0; i < 4; i++) this.s.seats[i].points += d[i];
  }

  /** Sichuan "wind and rain": kongs pay immediately. */
  private kongPayment(seat: number, kind: 'exposed' | 'added' | 'concealed', from: number | null) {
    if (this.v.id !== 'sichuan') return;
    const u = SICHUAN_UNIT;
    const d = [0, 0, 0, 0];
    if (kind === 'exposed' && from !== null) {
      d[from] -= 2 * u;
      d[seat] += 2 * u;
    } else {
      const per = kind === 'concealed' ? 2 * u : u;
      for (let i = 0; i < 4; i++) if (i !== seat && this.active(i)) { d[i] -= per; d[seat] += per; }
    }
    this.applyDelta(d);
    for (let i = 0; i < 4; i++) this.s.kongDelta[i] += d[i];
    this.emit({ t: 'kongPay', seat, delta: d });
  }

  private winDelta(seat: number, from: number | null, score: ScoreResult): number[] {
    const s = this.s;
    const d = [0, 0, 0, 0];
    const pay = (payer: number, amt: number) => { d[payer] -= amt; d[seat] += amt; };
    switch (this.v.id) {
      case 'hk': {
        const v = faanValue(score.faan);
        if (from === null) for (let i = 0; i < 4; i++) { if (i !== seat) pay(i, v); }
        else pay(from, 2 * v);
        break;
      }
      case 'taiwan': {
        const isDealer = seat === s.dealer;
        if (from === null) for (let i = 0; i < 4; i++) { if (i !== seat) pay(i, taiwanValue(score.faan + (isDealer || i === s.dealer ? 1 : 0))); }
        else pay(from, taiwanValue(score.faan + (isDealer || from === s.dealer ? 1 : 0)));
        break;
      }
      case 'sichuan': {
        const v = sichuanValue(score.faan);
        if (from === null) for (let i = 0; i < 4; i++) { if (i !== seat && this.active(i)) pay(i, v); }
        else pay(from, v);
        break;
      }
      case 'riichi': {
        const base = basePoints(score);
        const dealer = seat === s.dealer;
        const honba = s.honba;
        if (from === null) {
          for (let i = 0; i < 4; i++) {
            if (i === seat) continue;
            const mult = dealer || i === s.dealer ? 2 : 1;
            pay(i, roundUp100(base * mult) + 100 * honba);
          }
        } else {
          pay(from, roundUp100(base * (dealer ? 6 : 4)) + 300 * honba);
        }
        if (s.riichiSticks) {
          d[seat] += 1000 * s.riichiSticks;
          s.riichiSticks = 0;
        }
        break;
      }
    }
    return d;
  }

  private recordWin(seat: number, from: number | null, winTile: TileKind | null, score: ScoreResult) {
    const d = this.winDelta(seat, from, score);
    this.applyDelta(d);
    this.s.wins.push({ seat, from, winTile, score, delta: d });
    this.s.seats[seat].won = true;
    this.emit({ t: 'win', seat, selfDraw: from === null, from });
  }

  /** After one or more wins: end the hand, or (bloody battle) continue with those still in. */
  private afterWins(winners: number[], lastWinner: number) {
    const s = this.s;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    if (this.v.bloody) {
      const remaining = [0, 1, 2, 3].filter((i) => this.active(i));
      if (remaining.length >= 2 && this.liveTiles > 0) {
        s.drawnTileId = null;
        s.lastDiscard = null;
        s.afterKong = false;
        s.kongDiscarder = null;
        this.draw(this.nextActive(lastWinner), false);
        return;
      }
      if (remaining.length >= 2) return this.endExhausted();
    }
    void winners;
    this.finishHand(null, null);
  }

  private endExhausted() {
    const s = this.s;
    this.emit({ t: 'exhausted' });
    const tenpai = [0, 1, 2, 3].map((i) => this.active(i) && this.waitsFor(i).length > 0);
    const d = [0, 0, 0, 0];
    if (this.v.id === 'riichi' && s.wins.length === 0) {
      const n = tenpai.filter(Boolean).length;
      if (n > 0 && n < 4) {
        for (let i = 0; i < 4; i++) d[i] = tenpai[i] ? 3000 / n : -3000 / (4 - n);
      }
    }
    if (this.v.id === 'sichuan') {
      const active = [0, 1, 2, 3].filter((i) => this.active(i));
      const pig = (i: number) => s.seats[i].hand.some((t) => t.k[0] === s.seats[i].voidSuit);
      const capVal = sichuanValue(SICHUAN_CAP);
      for (const i of active) {
        if (pig(i)) {
          // 查花猪: still holding the void suit — pay the cap to every non-pig still playing
          for (const j of active) if (j !== i && !pig(j)) { d[i] -= capVal; d[j] += capVal; }
        }
      }
      // 查大叫: players not ready pay ready players their best possible hand
      for (const i of active) {
        if (pig(i) || !tenpai[i]) continue;
        let best = 0;
        for (const k of this.waitsFor(i)) {
          const fake: Tile = { id: -999, k };
          const sc = this.evaluateWin(i, fake);
          if (sc) best = Math.max(best, sichuanValue(sc.faan));
        }
        for (const j of active) if (j !== i && !pig(j) && !tenpai[j]) { d[j] -= best; d[i] += best; }
      }
    }
    this.applyDelta(d);
    this.finishHand(tenpai, d);
  }

  private finishHand(tenpai: boolean[] | null, drawDelta: number[] | null) {
    const s = this.s;
    const total = [0, 0, 0, 0];
    for (const w of s.wins) for (let i = 0; i < 4; i++) total[i] += w.delta[i];
    for (let i = 0; i < 4; i++) total[i] += s.kongDelta[i] + (drawDelta?.[i] ?? 0);
    const first = s.wins[0] ?? null;
    const result: HandResult = {
      wins: s.wins.slice(),
      winner: first?.seat ?? null,
      from: first?.from ?? null,
      winTile: first?.winTile ?? null,
      score: first?.score ?? null,
      delta: total,
      hands: s.seats.map((x) => sortTiles(x.hand)),
      melds: s.seats.map((x) => x.melds),
      flowers: s.seats.map((x) => x.flowers),
      tenpai: s.wins.length === 0 || this.v.bloody ? tenpai : null,
      drawDelta,
      kongDelta: s.kongDelta.slice(),
    };
    s.result = result;
    s.history.push(result);
    s.phase = 'handOver';
    s.drawnTileId = null;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
  }

  /** Advance from handOver to the next hand (or end of match). */
  nextHand() {
    const s = this.s;
    if (s.phase !== 'handOver') return;
    const r = s.result;
    if (r) {
      s.handNo++;
      let rotate: boolean;
      let newDealer: number | null = null;
      switch (this.v.id) {
        case 'riichi': {
          const dealerWon = r.wins.some((w) => w.seat === s.dealer);
          const dealerTenpai = r.wins.length === 0 && !!r.tenpai?.[s.dealer];
          rotate = !(dealerWon || dealerTenpai);
          if (r.wins.length === 0 || !rotate) s.honba++;
          else s.honba = 0;
          break;
        }
        case 'sichuan':
          // the first winner deals next
          if (r.wins.length && r.wins[0].seat !== s.dealer) newDealer = r.wins[0].seat;
          rotate = false;
          break;
        default:
          rotate = !(r.winner === null || r.winner === s.dealer);
      }
      if (newDealer !== null) {
        s.dealer = newDealer;
        s.rotations++;
      } else if (rotate) {
        s.dealer = (s.dealer + 1) % 4;
        s.rotations++;
      }
    }
    const bust = this.v.id === 'riichi' && s.seats.some((x) => x.points < 0);
    const done = this.v.endByRotation
      ? s.rotations >= s.rules.hands || s.handNo >= s.rules.hands * 4
      : s.handNo >= s.rules.hands;
    if (done || bust) {
      s.phase = 'matchOver';
      this.emit({ t: 'matchOver' });
      return;
    }
    this.startHand();
  }

  standings() {
    return [0, 1, 2, 3].sort((a, b) => this.s.seats[b].points - this.s.seats[a].points || a - b);
  }

  // -------------------------------------------------------------------------
  // Views

  view(seat: number): PlayerView {
    const s = this.s;
    const reveal = s.phase === 'handOver' || s.phase === 'matchOver';
    return {
      you: seat,
      variant: this.v.id,
      rules: s.rules,
      handNo: s.handNo,
      roundWind: this.roundWind,
      dealer: s.dealer,
      turn: s.turn,
      phase: s.phase,
      wallCount: this.liveTiles,
      drawnTileId: s.turn === seat ? s.drawnTileId : null,
      lastDiscard: s.lastDiscard,
      doraIndicators: s.indicators.slice(0, s.doraRevealed),
      riichiSticks: s.riichiSticks,
      honba: s.honba,
      seats: s.seats.map((st, i) => ({
        name: st.name,
        points: st.points,
        seatWind: this.seatWind(i),
        handCount: st.hand.length,
        hand: i === seat || reveal || (this.v.bloody && st.won) ? st.hand : null,
        melds: st.melds.map((m) =>
          m.concealed && i !== seat && !reveal
            ? { ...m, tiles: m.tiles.map((t, j) => (j === 1 || j === 2 ? t : { id: -1 - j - i * 10, k: 'back' })) }
            : m,
        ),
        discards: st.discards,
        flowers: st.flowers,
        riichiTileId: st.riichi?.tileId ?? null,
        voidSuit: s.phase === 'void' && i !== seat ? (st.voidSuit ? '?' : null) : st.voidSuit,
        won: st.won,
        furiten: i === seat && this.v.riichi ? this.isFuriten(i) : false,
      })),
      legal: this.legal(seat),
      waitingOn:
        s.phase === 'claim' ? s.claimOptions.map((o, i) => (o && !s.claimResponses[i] ? i : -1)).filter((i) => i >= 0)
        : s.phase === 'turn' ? [s.turn]
        : s.phase === 'void' ? [0, 1, 2, 3].filter((i) => !s.seats[i].voidSuit)
        : [],
      wins: s.wins,
      result: s.result,
      eventSeq: s.eventSeq,
      standings: s.phase === 'matchOver' ? this.standings() : null,
    };
  }
}

export interface SeatView {
  name: string;
  points: number;
  seatWind: number;
  handCount: number;
  hand: Tile[] | null;
  melds: Meld[];
  discards: Tile[];
  flowers: Tile[];
  riichiTileId: number | null;
  voidSuit: string | null;
  won: boolean;
  furiten: boolean;
}

export interface PlayerView {
  you: number;
  variant: VariantId;
  rules: Rules;
  handNo: number;
  roundWind: number;
  dealer: number;
  turn: number;
  phase: Phase;
  wallCount: number;
  drawnTileId: number | null;
  lastDiscard: { seat: number; tile: Tile } | null;
  doraIndicators: Tile[];
  riichiSticks: number;
  honba: number;
  seats: SeatView[];
  legal: Legal;
  waitingOn: number[];
  wins: WinRecord[];
  result: HandResult | null;
  eventSeq: number;
  standings: number[] | null;
}

export { windKind, idx, doraFrom };
