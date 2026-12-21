import {
  Action, BotProfile, ClientMsg, decide, DEFAULT_RULES, Game, rulesFor, variantOf, PlayerView, RoomInfo, Rules, ServerMsg,
} from '@pm/engine';

export interface Client {
  id: string;
  name: string;
  avatar: string;
  send(msg: ServerMsg): void;
  room: Room | null;
  lastSeq: number;
}

interface Seat {
  kind: 'human' | 'bot' | 'empty';
  clientId: string | null;
  name: string;
  avatar: string;
  profile: BotProfile;
  ready: boolean;
}

const BOT_POOL: { name: string; avatar: string; profile: BotProfile }[] = [
  { name: 'Zhu Bajie', avatar: 'bajie', profile: { personality: 'greedy', skill: 1 } },
  { name: 'Sha Wujing', avatar: 'wujing', profile: { personality: 'defensive', skill: 2 } },
  { name: 'White Dragon Horse', avatar: 'dragonhorse', profile: { personality: 'flush', skill: 1 } },
  { name: 'Red Boy', avatar: 'redboy', profile: { personality: 'trickster', skill: 1 } },
  { name: 'Princess Iron Fan', avatar: 'ironfan', profile: { personality: 'balanced', skill: 2 } },
  { name: 'Nezha', avatar: 'nezha', profile: { personality: 'honors', skill: 2 } },
  { name: 'Erlang Shen', avatar: 'erlang', profile: { personality: 'balanced', skill: 3 } },
  { name: 'Bull Demon King', avatar: 'bull', profile: { personality: 'greedy', skill: 2 } },
];

export const TURN_MS = 25_000;
export const CLAIM_MS = 10_000;
export const NEXT_MS = 30_000;
export const QUICK_FILL_MS = 15_000;
const BOT_DELAY_TURN = 900;
const BOT_DELAY_CLAIM = 600;

export class Room {
  seats: Seat[] = [0, 1, 2, 3].map(() => emptySeat());
  game: Game | null = null;
  status: 'lobby' | 'playing' | 'ended' = 'lobby';
  hostId: string | null = null;
  timer: ReturnType<typeof setTimeout> | null = null;
  deadline: number | null = null;
  deadlineKey = '';
  autoStartAt: number | null = null;
  lastActivity = Date.now();
  clients = new Map<string, Client>();

  constructor(public code: string, public rules: Rules, public isPublic: boolean) {}

  // ---------------------------------------------------------------------------
  // membership

  seatOf(clientId: string) {
    return this.seats.findIndex((s) => s.kind === 'human' && s.clientId === clientId);
  }

  hasRoom() {
    return this.status === 'lobby' && this.seats.some((s) => s.kind === 'empty');
  }

  join(c: Client): string | null {
    let seat = this.seatOf(c.id);
    if (seat < 0) {
      if (this.status !== 'lobby') return 'That game has already started.';
      seat = this.seats.findIndex((s) => s.kind === 'empty');
      if (seat < 0) {
        // replace a bot if any
        seat = this.seats.findIndex((s) => s.kind === 'bot');
        if (seat < 0) return 'Room is full.';
      }
      this.seats[seat] = { kind: 'human', clientId: c.id, name: c.name, avatar: c.avatar, profile: BOT_POOL[0].profile, ready: false };
    } else {
      this.seats[seat].name = c.name;
      this.seats[seat].avatar = c.avatar;
    }
    if (!this.hostId || this.seatOf(this.hostId) < 0) this.hostId = c.id;
    this.clients.set(c.id, c);
    c.room = this;
    c.lastSeq = 0;
    if (this.isPublic && this.status === 'lobby') {
      if (this.seats.every((s) => s.kind !== 'empty')) this.autoStartAt = Date.now() + 1500;
      else if (!this.autoStartAt) this.autoStartAt = Date.now() + QUICK_FILL_MS;
    }
    this.touch();
    this.broadcastRoom();
    if (this.game) this.sendView(c);
    this.schedule();
    return null;
  }

  leave(c: Client) {
    const seat = this.seatOf(c.id);
    this.clients.delete(c.id);
    c.room = null;
    if (seat >= 0) {
      if (this.status === 'lobby') {
        this.seats[seat] = emptySeat();
      } else {
        // a bot takes over the abandoned seat
        const b = BOT_POOL[seat % BOT_POOL.length];
        this.seats[seat] = { kind: 'bot', clientId: null, name: `${this.seats[seat].name} (bot)`, avatar: this.seats[seat].avatar, profile: b.profile, ready: true };
      }
    }
    if (this.hostId === c.id) {
      const next = this.seats.find((s) => s.kind === 'human' && s.clientId && this.clients.has(s.clientId));
      this.hostId = next?.clientId ?? null;
    }
    this.broadcastRoom();
    this.schedule();
  }

  disconnect(c: Client) {
    this.clients.delete(c.id);
    this.broadcastRoom();
    this.schedule();
  }

  isConnected(seat: number) {
    const s = this.seats[seat];
    return s.kind === 'human' && !!s.clientId && this.clients.has(s.clientId);
  }

  humansConnected() {
    return this.seats.filter((_, i) => this.isConnected(i)).length;
  }

  touch() {
    this.lastActivity = Date.now();
  }

  // ---------------------------------------------------------------------------
  // messages

  handle(c: Client, m: ClientMsg) {
    this.touch();
    const seat = this.seatOf(c.id);
    const isHost = this.hostId === c.id;
    switch (m.t) {
      case 'addBot': {
        if (!isHost || this.status !== 'lobby') return;
        const i = this.seats.findIndex((s) => s.kind === 'empty');
        if (i < 0) return;
        const used = new Set(this.seats.map((s) => s.name));
        const b = BOT_POOL.find((x) => !used.has(x.name)) ?? BOT_POOL[0];
        this.seats[i] = { kind: 'bot', clientId: null, name: b.name, avatar: b.avatar, profile: b.profile, ready: true };
        this.broadcastRoom();
        return;
      }
      case 'removeBot': {
        if (!isHost || this.status !== 'lobby') return;
        if (this.seats[m.seat]?.kind === 'bot') this.seats[m.seat] = emptySeat();
        this.broadcastRoom();
        return;
      }
      case 'start': {
        if (!isHost) return;
        if (this.status === 'playing') return;
        this.start();
        return;
      }
      case 'act': {
        if (!this.game || seat < 0) return;
        const r = this.game.act(seat, m.action as Action);
        if (!r.ok) c.send({ t: 'error', msg: r.error ?? 'illegal' });
        this.afterChange();
        return;
      }
      case 'next': {
        if (!this.game || seat < 0) return;
        this.seats[seat].ready = true;
        this.schedule();
        return;
      }
      case 'chat': {
        const text = String(m.text ?? '').slice(0, 140).trim();
        if (!text || seat < 0) return;
        for (const cl of this.clients.values()) cl.send({ t: 'chat', seat, name: this.seats[seat].name, text });
        return;
      }
      case 'emote': {
        if (seat < 0) return;
        for (const cl of this.clients.values()) cl.send({ t: 'emote', seat, id: String(m.id).slice(0, 20) });
        return;
      }
    }
  }

  start() {
    // fill empty seats with bots
    const used = new Set(this.seats.map((s) => s.name));
    for (let i = 0; i < 4; i++) {
      if (this.seats[i].kind === 'empty') {
        const b = BOT_POOL.find((x) => !used.has(x.name)) ?? BOT_POOL[i];
        used.add(b.name);
        this.seats[i] = { kind: 'bot', clientId: null, name: b.name, avatar: b.avatar, profile: b.profile, ready: true };
      }
    }
    this.autoStartAt = null;
    this.game = new Game(this.seats.map((s) => s.name), this.rules);
    this.game.startHand();
    this.status = 'playing';
    for (const c of this.clients.values()) c.lastSeq = 0;
    this.broadcastRoom();
    this.afterChange();
  }

  // ---------------------------------------------------------------------------
  // flow control

  private afterChange() {
    this.broadcastView();
    this.schedule();
  }

  private botControlled(seat: number) {
    return this.seats[seat].kind === 'bot' || !this.isConnected(seat);
  }

  private waiting(): number[] {
    const g = this.game!;
    const s = g.s;
    if (s.phase === 'void') return [0, 1, 2, 3].filter((i) => !s.seats[i].voidSuit);
    if (s.phase === 'turn') return [s.turn];
    if (s.phase === 'claim') return [0, 1, 2, 3].filter((i) => s.claimOptions[i] && !s.claimResponses[i]);
    return [];
  }

  schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const now = Date.now();

    if (this.status === 'lobby' && this.autoStartAt) {
      if (this.humansConnected() === 0) { this.autoStartAt = null; return; }
      this.timer = setTimeout(() => this.start(), Math.max(0, this.autoStartAt - now));
      return;
    }
    const g = this.game;
    if (!g || this.status !== 'playing') return;
    if (this.humansConnected() === 0) return; // freeze while nobody watches

    const phase = g.s.phase;
    if (phase === 'matchOver') {
      this.status = 'ended';
      for (const st of this.seats) st.ready = false;
      this.broadcastRoom();
      return;
    }
    if (phase === 'handOver') {
      for (let i = 0; i < 4; i++) if (this.botControlled(i)) this.seats[i].ready = true;
      const key = `next:${g.s.handNo}`;
      if (this.deadlineKey !== key) { this.deadlineKey = key; this.deadline = now + NEXT_MS; this.broadcastView(); }
      const allReady = this.seats.every((s) => s.ready);
      const fire = () => {
        for (const st of this.seats) st.ready = false;
        g.nextHand();
        this.afterChange();
      };
      this.timer = setTimeout(fire, allReady ? 1200 : Math.max(0, this.deadline! - now));
      return;
    }

    const waiting = this.waiting();
    const botSeat = waiting.find((i) => this.botControlled(i));
    const key = `${g.s.eventSeq}:${phase}`;
    if (this.deadlineKey !== key) {
      this.deadlineKey = key;
      this.deadline = now + (phase === 'turn' ? TURN_MS : CLAIM_MS);
      if (waiting.some((i) => !this.botControlled(i))) this.broadcastView();
    }
    if (botSeat !== undefined) {
      this.timer = setTimeout(() => {
        const a = decide(g.view(botSeat), this.seats[botSeat].kind === 'bot' ? this.seats[botSeat].profile : { personality: 'balanced', skill: 1 });
        if (a) g.act(botSeat, a);
        this.afterChange();
      }, phase === 'turn' ? BOT_DELAY_TURN : BOT_DELAY_CLAIM);
      return;
    }
    // humans only: enforce the deadline
    this.timer = setTimeout(() => {
      for (const i of this.waiting()) {
        const v = g.view(i);
        if (v.legal.chooseVoid) {
          const hand = v.seats[i].hand!;
          const suit = ['m', 'p', 's'].sort((a, b) => hand.filter((t) => t.k[0] === a).length - hand.filter((t) => t.k[0] === b).length)[0];
          g.act(i, { type: 'void', suit });
        } else if (v.legal.discard) {
          const ok = v.legal.discardable;
          let id = v.drawnTileId ?? v.seats[i].hand![v.seats[i].hand!.length - 1].id;
          if (ok && !ok.includes(id)) id = ok[0];
          g.act(i, { type: 'discard', tileId: id });
        } else if (v.legal.pass) {
          g.act(i, { type: 'pass' });
        }
      }
      this.afterChange();
    }, Math.max(0, this.deadline! - now));
  }

  // ---------------------------------------------------------------------------
  // output

  info(forClient: string): RoomInfo {
    return {
      code: this.code,
      isPublic: this.isPublic,
      status: this.status,
      rules: this.rules,
      mySeat: this.seatOf(forClient),
      autoStartAt: this.autoStartAt,
      seats: this.seats.map((s, i) => ({
        kind: s.kind,
        name: s.name,
        avatar: s.avatar,
        connected: s.kind === 'bot' || this.isConnected(i),
        ready: s.ready,
        isHost: s.kind === 'human' && s.clientId === this.hostId,
      })),
    };
  }

  broadcastRoom() {
    for (const c of this.clients.values()) c.send({ t: 'room', room: this.info(c.id) });
  }

  sendView(c: Client) {
    if (!this.game) return;
    const seat = this.seatOf(c.id);
    if (seat < 0) return;
    const view: PlayerView = this.game.view(seat);
    const events = this.game.eventsSince(c.lastSeq);
    c.lastSeq = this.game.s.eventSeq;
    c.send({ t: 'view', view, events, deadline: this.deadline, serverNow: Date.now() });
  }

  broadcastView() {
    for (const c of this.clients.values()) this.sendView(c);
  }

  dispose() {
    if (this.timer) clearTimeout(this.timer);
  }
}

function emptySeat(): Seat {
  return { kind: 'empty', clientId: null, name: '', avatar: '', profile: BOT_POOL[0].profile, ready: false };
}

export function sanitizeRules(r: Partial<Rules> | undefined): Rules {
  const x = r ?? {};
  const v = variantOf(typeof x.variant === 'string' ? x.variant : 'hk');
  const base = rulesFor(v.id);
  const hands = v.handOptions.map(([n]) => n).includes(Number(x.hands)) ? Number(x.hands) : base.hands;
  const minFaan = v.minFaanOptions.map(([n]) => n).includes(Number(x.minFaan)) ? Number(x.minFaan) : base.minFaan;
  return rulesFor(v.id, { hands, minFaan, flowers: v.flowers && (x.flowers === undefined ? base.flowers : !!x.flowers) });
}
