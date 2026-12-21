import type { Action, GameEvent, PlayerView, RoomInfo } from '@pm/engine';

export interface SeatMeta {
  name: string;
  avatar: string; // character id
  isBot: boolean;
  connected: boolean;
}

export interface ChatLine {
  seat: number;
  name: string;
  text: string;
  at: number;
}

export interface TableState {
  mode: 'local' | 'online';
  view: PlayerView | null;
  seats: SeatMeta[];
  /** local-clock deadline for the current decision, if any */
  deadline: number | null;
  chat: ChatLine[];
  emotes: { seat: number; id: string; at: number }[];
  room: RoomInfo | null;
  status: 'connecting' | 'online' | 'offline' | 'ready';
  error: string | null;
}

export interface Controller {
  state: TableState;
  subscribe(fn: (s: TableState) => void): () => void;
  onEvents(fn: (e: GameEvent[]) => void): () => void;
  act(a: Action): void;
  next(): void;
  chat(text: string): void;
  emote(id: string): void;
  dispose(): void;
  /** freeze bots while a tutorial popup is open (offline only) */
  pause?(on: boolean): void;
}

export class Emitter {
  private subs = new Set<(s: TableState) => void>();
  private evs = new Set<(e: GameEvent[]) => void>();
  constructor(public state: TableState) {}
  subscribe(fn: (s: TableState) => void) {
    this.subs.add(fn);
    fn(this.state);
    return () => void this.subs.delete(fn);
  }
  onEvents(fn: (e: GameEvent[]) => void) {
    this.evs.add(fn);
    return () => void this.evs.delete(fn);
  }
  set(patch: Partial<TableState>) {
    this.state = { ...this.state, ...patch };
    this.subs.forEach((f) => f(this.state));
  }
  events(e: GameEvent[]) {
    if (e.length) this.evs.forEach((f) => f(e));
  }
}
