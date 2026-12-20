// Authoritative mahjong game state machine. Pure logic: no timers, no I/O.
// Controllers (local table, network server) drive it via act() and query views.
import { faanValue, MeldInfo, scoreHand, ScoreResult } from './scoring';
import {
  buildTileSet, compareTiles, idx, isBonus, isSuited, rankOf, sortTiles, Tile, TileKind, windKind,
} from './tiles';

export interface Rules {
  /** number of hands in the match */
  hands: number;
  /** minimum faan required to declare a win */
  minFaan: number;
  /** play with flower & season bonus tiles */
  flowers: boolean;
  startPoints: number;
}

export const DEFAULT_RULES: Rules = { hands: 4, minFaan: 1, flowers: true, startPoints: 2000 };

export interface Meld {
  type: 'chow' | 'pung' | 'kong';
  tiles: Tile[];
  concealed: boolean;
  /** seat the claimed tile came from (null if formed from own hand) */
  from: number | null;
  /** id of the claimed tile */
  claimedId?: number;
}

export interface SeatState {
  name: string;
  hand: Tile[];
  melds: Meld[];
  discards: Tile[];
  flowers: Tile[];
  points: number;
}

export type Phase = 'turn' | 'claim' | 'handOver' | 'matchOver';

export type Action =
  | { type: 'discard'; tileId: number }
  | { type: 'tsumo' }
  | { type: 'selfKong'; kind: TileKind }
  | { type: 'ron' }
  | { type: 'pung' }
  | { type: 'kong' }
  | { type: 'chow'; kinds: TileKind[] }
  | { type: 'pass' };

export interface Legal {
  discard: boolean;
  tsumo: boolean;
  selfKongs: TileKind[];
  ron: boolean;
  pung: boolean;
  kong: boolean;
  chows: TileKind[][];
  pass: boolean;
}

export interface HandResult {
  winner: number | null; // null = exhaustive draw
  from: number | null; // discarder (null for self-draw / draw)
  winTile: TileKind | null;
  score: ScoreResult | null;
  /** point change per seat */
  delta: number[];
  hands: Tile[][];
  melds: Meld[][];
  flowers: Tile[][];
}

export type GameEvent =
  | { t: 'deal'; hand: number }
  | { t: 'draw'; seat: number }
  | { t: 'flower'; seat: number; tile: Tile }
  | { t: 'discard'; seat: number; tile: Tile }
  | { t: 'claim'; seat: number; kind: 'pung' | 'kong' | 'chow'; from: number }
  | { t: 'selfKong'; seat: number; kind: TileKind; added: boolean }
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
  drawnTileId: number | null;
  lastDiscard: { seat: number; tile: Tile } | null;
  claimOptions: (Legal | null)[];
  claimResponses: (Action | null)[];
  afterKong: boolean;
  firstGoAround: boolean;
  result: HandResult | null;
  history: HandResult[];
  seed: number;
  eventSeq: number;
}

// ---------------------------------------------------------------------------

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

const EMPTY_LEGAL: Legal = { discard: false, tsumo: false, selfKongs: [], ron: false, pung: false, kong: false, chows: [], pass: false };

export class Game {
  s: GameSnapshot;
  events: { seq: number; e: GameEvent }[] = [];
  private rng: () => number;

  constructor(names: string[], rules: Partial<Rules> = {}, seed = Date.now() & 0xffffffff) {
    const r = { ...DEFAULT_RULES, ...rules };
    this.rng = mulberry32(seed);
    this.s = {
      rules: r,
      seats: names.map((name) => ({ name, hand: [], melds: [], discards: [], flowers: [], points: r.startPoints })),
      handNo: 0,
      rotations: 0,
      dealer: 0,
      turn: 0,
      phase: 'handOver',
      wall: [],
      drawnTileId: null,
      lastDiscard: null,
      claimOptions: [null, null, null, null],
      claimResponses: [null, null, null, null],
      afterKong: false,
      firstGoAround: true,
      result: null,
      history: [],
      seed,
      eventSeq: 0,
    };
  }

  private emit(e: GameEvent) {
    this.events.push({ seq: ++this.s.eventSeq, e });
    if (this.events.length > 200) this.events.splice(0, this.events.length - 200);
  }

  /** Events with seq greater than `since`. */
  eventsSince(since: number) {
    return this.events.filter((x) => x.seq > since);
  }

  get roundWind() {
    return Math.floor(this.s.rotations / 4) % 4;
  }

  seatWind(seat: number) {
    return (seat - this.s.dealer + 4) % 4;
  }

  // -------------------------------------------------------------------------
  // Hand lifecycle

  startHand() {
    const s = this.s;
    if (s.phase === 'matchOver') return;
    const tiles = buildTileSet(s.rules.flowers);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    s.wall = tiles;
    for (const seat of s.seats) {
      seat.hand = [];
      seat.melds = [];
      seat.discards = [];
      seat.flowers = [];
    }
    s.result = null;
    s.lastDiscard = null;
    s.afterKong = false;
    s.firstGoAround = true;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    this.emit({ t: 'deal', hand: s.handNo });
    // deal 13 to each, starting with dealer
    for (let r = 0; r < 13; r++) {
      for (let k = 0; k < 4; k++) {
        const seat = (s.dealer + k) % 4;
        s.seats[seat].hand.push(s.wall.shift()!);
      }
    }
    // replace flowers in seat order
    for (let k = 0; k < 4; k++) {
      const seat = (s.dealer + k) % 4;
      this.replaceFlowers(seat);
    }
    for (const seat of s.seats) seat.hand = sortTiles(seat.hand);
    s.turn = s.dealer;
    this.draw(s.dealer, false);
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
  // Legal actions

  legal(seat: number): Legal {
    const s = this.s;
    if (s.phase === 'turn' && s.turn === seat) {
      const st = s.seats[seat];
      const hasDrawn = s.drawnTileId !== null;
      return {
        ...EMPTY_LEGAL,
        discard: true,
        tsumo: hasDrawn && this.canSelfWin(seat),
        selfKongs: s.wall.length > 0 ? this.selfKongOptions(seat) : [],
      };
    }
    if (s.phase === 'claim') {
      const o = s.claimOptions[seat];
      if (o && !s.claimResponses[seat]) return o;
    }
    return EMPTY_LEGAL;
  }

  private selfKongOptions(seat: number): TileKind[] {
    const st = this.s.seats[seat];
    const out: TileKind[] = [];
    const cnt: Record<string, number> = {};
    for (const t of st.hand) cnt[t.k] = (cnt[t.k] ?? 0) + 1;
    for (const k in cnt) if (cnt[k] === 4) out.push(k);
    for (const m of st.melds) {
      if (m.type === 'pung' && cnt[m.tiles[0].k]) out.push(m.tiles[0].k);
    }
    return out;
  }

  private winContext(seat: number, extra: TileKind | null, opts: { selfDraw: boolean; robbingKong?: boolean }) {
    const s = this.s;
    const st = s.seats[seat];
    const concealed = st.hand.map((t) => t.k);
    if (extra) concealed.push(extra);
    const winTile = extra ?? st.hand.find((t) => t.id === s.drawnTileId)?.k ?? concealed[concealed.length - 1];
    const melds: MeldInfo[] = st.melds.map((m) => ({ type: m.type, kinds: m.tiles.map((t) => t.k), concealed: m.concealed }));
    return {
      concealed,
      melds,
      winTile,
      selfDraw: opts.selfDraw,
      seatWind: this.seatWind(seat),
      roundWind: this.roundWind,
      flowers: st.flowers.map((t) => t.k),
      lastTile: s.wall.length === 0,
      kongReplacement: opts.selfDraw && s.afterKong,
      robbingKong: opts.robbingKong,
      heavenly: opts.selfDraw && s.firstGoAround && seat === s.dealer && st.discards.length === 0 && st.melds.length === 0,
      earthly: !opts.selfDraw && s.firstGoAround && s.lastDiscard?.seat === s.dealer && s.seats[s.dealer].discards.length === 1 && st.discards.length === 0 && s.seats.every((x) => x.melds.length === 0),
      useFlowers: s.rules.flowers,
    };
  }

  scoreFor(seat: number, extra: TileKind | null, selfDraw: boolean): ScoreResult | null {
    return scoreHand(this.winContext(seat, extra, { selfDraw }));
  }

  private canSelfWin(seat: number) {
    const sc = this.scoreFor(seat, null, true);
    return !!sc && sc.faan >= this.s.rules.minFaan;
  }

  private computeClaimOptions(discarder: number, tile: Tile) {
    const s = this.s;
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    let any = false;
    for (let seat = 0; seat < 4; seat++) {
      if (seat === discarder) continue;
      const st = s.seats[seat];
      const same = st.hand.filter((t) => t.k === tile.k).length;
      const sc = this.scoreFor(seat, tile.k, false);
      const ron = !!sc && sc.faan >= s.rules.minFaan;
      const wallLeft = s.wall.length > 0;
      const pung = wallLeft && same >= 2;
      const kong = wallLeft && same >= 3;
      const chows: TileKind[][] = [];
      if (wallLeft && seat === (discarder + 1) % 4 && isSuited(tile.k)) {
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
      case 'discard': {
        const tile = st.hand.find((t) => t.id === a.tileId);
        if (!tile) return { ok: false, error: 'tile not in hand' };
        st.hand = sortTiles(st.hand.filter((t) => t !== tile));
        st.discards.push(tile);
        s.drawnTileId = null;
        s.afterKong = false;
        s.lastDiscard = { seat, tile };
        this.emit({ t: 'discard', seat, tile });
        if (seat === (s.dealer + 3) % 4) s.firstGoAround = false;
        if (this.computeClaimOptions(seat, tile)) {
          s.phase = 'claim';
        } else {
          this.draw((seat + 1) % 4, false);
        }
        return { ok: true };
      }
      case 'tsumo': {
        if (!legal.tsumo) return { ok: false, error: 'not a winning hand' };
        const score = this.scoreFor(seat, null, true)!;
        const winTile = st.hand.find((t) => t.id === s.drawnTileId)?.k ?? null;
        this.endWin(seat, null, winTile, score);
        return { ok: true };
      }
      case 'selfKong': {
        if (!legal.selfKongs.includes(a.kind)) return { ok: false, error: 'cannot kong' };
        const pung = st.melds.find((m) => m.type === 'pung' && m.tiles[0].k === a.kind);
        if (pung) {
          const t = st.hand.find((x) => x.k === a.kind)!;
          st.hand = st.hand.filter((x) => x !== t);
          pung.type = 'kong';
          pung.tiles.push(t);
          this.emit({ t: 'selfKong', seat, kind: a.kind, added: true });
        } else {
          const four = st.hand.filter((x) => x.k === a.kind);
          st.hand = st.hand.filter((x) => x.k !== a.kind);
          st.melds.push({ type: 'kong', tiles: four, concealed: true, from: null });
          this.emit({ t: 'selfKong', seat, kind: a.kind, added: false });
        }
        st.hand = sortTiles(st.hand);
        s.firstGoAround = false;
        s.afterKong = true;
        this.draw(seat, true);
        if (s.phase === 'turn') s.afterKong = true;
        return { ok: true };
      }
      default:
        return { ok: false, error: 'bad action for turn' };
    }
  }

  private tryResolveClaims() {
    const s = this.s;
    const pending = s.claimOptions.some((o, i) => o && !s.claimResponses[i]);
    const ld = s.lastDiscard!;
    const order = [1, 2, 3].map((d) => (ld.seat + d) % 4);
    // A win from the nearest seat can resolve immediately only if no nearer seat can still win.
    const winners = order.filter((i) => s.claimResponses[i]?.type === 'ron');
    if (winners.length) {
      const first = winners[0];
      const nearerUndecided = order
        .slice(0, order.indexOf(first))
        .some((i) => s.claimOptions[i]?.ron && !s.claimResponses[i]);
      if (!nearerUndecided) return this.resolveRon(first);
    }
    if (pending) return;
    // all responded, no ron
    for (const i of order) {
      const r = s.claimResponses[i];
      if (r && (r.type === 'pung' || r.type === 'kong')) return this.resolveMeldClaim(i, r);
    }
    for (const i of order) {
      const r = s.claimResponses[i];
      if (r && r.type === 'chow') return this.resolveMeldClaim(i, r);
    }
    // nobody claimed
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    this.draw((ld.seat + 1) % 4, false);
  }

  private resolveRon(seat: number) {
    const s = this.s;
    const ld = s.lastDiscard!;
    const score = this.scoreFor(seat, ld.tile.k, false)!;
    // move tile into winner's hand for the reveal
    s.seats[ld.seat].discards = s.seats[ld.seat].discards.filter((t) => t !== ld.tile);
    s.seats[seat].hand = sortTiles([...s.seats[seat].hand, ld.tile]);
    this.endWin(seat, ld.seat, ld.tile.k, score);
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
      for (const k of need) {
        const t = st.hand.find((x) => x.k === k && !take.includes(x))!;
        take.push(t);
      }
    } else {
      type = a.type === 'kong' ? 'kong' : 'pung';
      take = st.hand.filter((x) => x.k === ld.tile.k).slice(0, type === 'kong' ? 3 : 2);
    }
    st.hand = st.hand.filter((x) => !take.includes(x));
    const tiles = [...take, ld.tile].sort(compareTiles);
    st.melds.push({ type, tiles, concealed: false, from: ld.seat, claimedId: ld.tile.id });
    this.emit({ t: 'claim', seat, kind: type, from: ld.seat });
    s.claimOptions = [null, null, null, null];
    s.claimResponses = [null, null, null, null];
    s.firstGoAround = false;
    s.lastDiscard = null;
    s.turn = seat;
    if (type === 'kong') {
      s.afterKong = true;
      this.draw(seat, true);
      if (s.phase === 'turn') s.afterKong = true;
    } else {
      s.drawnTileId = null;
      s.phase = 'turn';
    }
  }

  private endWin(seat: number, from: number | null, winTile: TileKind | null, score: ScoreResult) {
    const s = this.s;
    const v = faanValue(score.faan);
    const delta = [0, 0, 0, 0];
    if (from === null) {
      for (let i = 0; i < 4; i++) if (i !== seat) { delta[i] -= v; delta[seat] += v; }
    } else {
      delta[from] -= 2 * v;
      delta[seat] += 2 * v;
    }
    this.emit({ t: 'win', seat, selfDraw: from === null, from });
    this.finishHand({ winner: seat, from, winTile, score, delta });
  }

  private endExhausted() {
    this.emit({ t: 'exhausted' });
    this.finishHand({ winner: null, from: null, winTile: null, score: null, delta: [0, 0, 0, 0] });
  }

  private finishHand(r: Pick<HandResult, 'winner' | 'from' | 'winTile' | 'score' | 'delta'>) {
    const s = this.s;
    for (let i = 0; i < 4; i++) s.seats[i].points += r.delta[i];
    const result: HandResult = {
      ...r,
      hands: s.seats.map((x) => sortTiles(x.hand)),
      melds: s.seats.map((x) => x.melds),
      flowers: s.seats.map((x) => x.flowers),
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
    if (s.result) {
      // the hand is done; rotate dealer unless the dealer won or it was a draw
      const dealerKeeps = s.result.winner === null || s.result.winner === s.dealer;
      s.handNo++;
      if (!dealerKeeps) {
        s.dealer = (s.dealer + 1) % 4;
        s.rotations++;
      }
    }
    if (s.handNo >= s.rules.hands) {
      s.phase = 'matchOver';
      this.emit({ t: 'matchOver' });
      return;
    }
    this.startHand();
  }

  /** Standings: seat indexes sorted by points, descending. */
  standings() {
    return [0, 1, 2, 3].sort((a, b) => this.s.seats[b].points - this.s.seats[a].points);
  }

  // -------------------------------------------------------------------------
  // Views

  view(seat: number): PlayerView {
    const s = this.s;
    const reveal = s.phase === 'handOver' || s.phase === 'matchOver';
    return {
      you: seat,
      rules: s.rules,
      handNo: s.handNo,
      roundWind: this.roundWind,
      dealer: s.dealer,
      turn: s.turn,
      phase: s.phase,
      wallCount: s.wall.length,
      drawnTileId: s.turn === seat ? s.drawnTileId : null,
      lastDiscard: s.lastDiscard,
      seats: s.seats.map((st, i) => ({
        name: st.name,
        points: st.points,
        seatWind: this.seatWind(i),
        handCount: st.hand.length,
        hand: i === seat || reveal ? st.hand : null,
        melds: st.melds.map((m) =>
          m.concealed && i !== seat && !reveal
            ? { ...m, tiles: m.tiles.map((t, j) => (j === 1 || j === 2 ? t : { id: -1 - j, k: 'back' })) }
            : m,
        ),
        discards: st.discards,
        flowers: st.flowers,
      })),
      legal: this.legal(seat),
      waitingOn: s.phase === 'claim'
        ? s.claimOptions.map((o, i) => (o && !s.claimResponses[i] ? i : -1)).filter((i) => i >= 0)
        : s.phase === 'turn' ? [s.turn] : [],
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
}

export interface PlayerView {
  you: number;
  rules: Rules;
  handNo: number;
  roundWind: number;
  dealer: number;
  turn: number;
  phase: Phase;
  wallCount: number;
  drawnTileId: number | null;
  lastDiscard: { seat: number; tile: Tile } | null;
  seats: SeatView[];
  legal: Legal;
  waitingOn: number[];
  result: HandResult | null;
  eventSeq: number;
  standings: number[] | null;
}

export { windKind, idx };
