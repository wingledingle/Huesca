// Offline table: the engine runs in-app, bots play the other three seats.
import { Action, BotProfile, decide, Game, Rules } from '@pm/engine';
import { getProfile } from '../store';
import { Controller, Emitter, SeatMeta } from './controller';

export interface LocalSeat {
  name: string;
  avatar: string;
  profile: BotProfile;
}

const SPEEDS = { slow: [1100, 750], normal: [700, 450], fast: [350, 220] } as const;

export class LocalController extends Emitter implements Controller {
  game: Game;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastSeq = 0;
  private bots: LocalSeat[];
  private disposed = false;
  private paused = false;

  constructor(opponents: LocalSeat[], rules: Partial<Rules>, seed?: number) {
    const p = getProfile();
    const seats: SeatMeta[] = [
      { name: p.name, avatar: p.avatar, isBot: false, connected: true },
      ...opponents.map((o) => ({ name: o.name, avatar: o.avatar, isBot: true, connected: true })),
    ];
    super({ mode: 'local', view: null, seats, deadline: null, chat: [], emotes: [], room: null, status: 'ready', error: null });
    this.bots = opponents;
    this.game = new Game(seats.map((s) => s.name), rules, seed);
    this.game.startHand();
    this.refresh();
  }

  private refresh() {
    if (this.disposed) return;
    const evs = this.game.eventsSince(this.lastSeq);
    this.lastSeq = this.game.s.eventSeq;
    this.set({ view: this.game.view(0) });
    this.events(evs.map((x) => x.e));
    this.schedule();
  }

  pause(on: boolean) {
    this.paused = on;
    if (on && this.timer) clearTimeout(this.timer);
    if (!on) this.schedule();
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    if (this.paused) return;
    const s = this.game.s;
    if (s.phase === 'void') {
      const bot = [1, 2, 3].find((i) => !s.seats[i].voidSuit);
      if (bot !== undefined) this.timer = setTimeout(() => this.botAct(bot), this.delay(1));
    } else if (s.phase === 'turn' && s.turn !== 0) {
      this.timer = setTimeout(() => this.botAct(s.turn), this.delay(0));
    } else if (s.phase === 'claim') {
      const bot = [1, 2, 3].find((i) => s.claimOptions[i] && !s.claimResponses[i]);
      if (bot !== undefined) this.timer = setTimeout(() => this.botAct(bot), this.delay(1));
    }
  }

  private delay(kind: 0 | 1) {
    const sp = SPEEDS[getProfile().settings.speed] ?? SPEEDS.normal;
    return sp[kind];
  }

  private botAct(seat: number) {
    if (this.disposed) return;
    const a = decide(this.game.view(seat), this.bots[seat - 1].profile);
    if (a) {
      const r = this.game.act(seat, a);
      if (!r.ok) console.warn('bot action rejected', seat, a, r.error);
    }
    this.refresh();
  }

  act(a: Action) {
    const r = this.game.act(0, a);
    if (!r.ok) this.set({ error: r.error ?? null });
    this.refresh();
  }

  next() {
    this.game.nextHand();
    this.refresh();
  }

  chat() {}

  emote(id: string) {
    this.set({ emotes: [...this.state.emotes.slice(-5), { seat: 0, id, at: Date.now() }] });
  }

  dispose() {
    this.disposed = true;
    if (this.timer) clearTimeout(this.timer);
  }
}
