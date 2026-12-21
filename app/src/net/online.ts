// Online play over WebSocket. One instance handles lobby + table for a session.
import type { VariantId } from '@pm/engine';
import { Action, ClientMsg, PROTOCOL_VERSION, Rules, ServerMsg } from '@pm/engine';
import { getProfile } from '../store';
import { Controller, Emitter } from './controller';

export class OnlineController extends Emitter implements Controller {
  private ws: WebSocket | null = null;
  private url: string;
  private retry = 0;
  private closed = false;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private queue: ClientMsg[] = [];

  constructor(url: string) {
    super({ mode: 'online', view: null, seats: [], deadline: null, chat: [], emotes: [], room: null, status: 'connecting', error: null });
    this.url = url;
    this.connect();
  }

  private connect() {
    if (this.closed) return;
    this.set({ status: 'connecting' });
    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.set({ status: 'offline', error: 'Invalid server address.' });
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      const p = getProfile();
      this.raw({ t: 'hello', v: PROTOCOL_VERSION, clientId: p.clientId, name: p.name, avatar: p.avatar });
    };
    ws.onmessage = (e) => {
      let m: ServerMsg;
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      this.handle(m);
    };
    ws.onclose = () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      if (this.closed) return;
      this.set({ status: 'offline' });
      const wait = Math.min(10_000, 500 * 2 ** this.retry++);
      this.reconnectTimer = setTimeout(() => this.connect(), wait);
    };
    ws.onerror = () => {
      if (this.retry > 2) this.set({ error: `Can't reach the server at ${this.url}. Check Settings → Server.` });
    };
  }

  private handle(m: ServerMsg) {
    switch (m.t) {
      case 'welcome':
        this.set({ status: 'online', error: null });
        for (const q of this.queue.splice(0)) this.raw(q);
        if (this.pingTimer) clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => this.raw({ t: 'ping' }), 15_000);
        break;
      case 'room':
        this.set({
          room: m.room,
          seats: m.room.seats.map((s) => ({ name: s.name, avatar: s.avatar || 'wukong', isBot: s.kind === 'bot', connected: s.connected })),
          ...(m.room.status === 'lobby' ? { view: null } : {}),
        });
        break;
      case 'view': {
        const skew = Date.now() - m.serverNow;
        this.set({ view: m.view, deadline: m.deadline ? m.deadline + skew : null });
        this.events(m.events.map((x) => x.e));
        break;
      }
      case 'chat':
        this.set({ chat: [...this.state.chat.slice(-30), { seat: m.seat, name: m.name, text: m.text, at: Date.now() }] });
        break;
      case 'emote':
        this.set({ emotes: [...this.state.emotes.slice(-5), { seat: m.seat, id: m.id, at: Date.now() }] });
        break;
      case 'left':
        this.set({ room: null, view: null });
        break;
      case 'error':
        this.set({ error: m.msg });
        break;
    }
  }

  private raw(m: ClientMsg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  send(m: ClientMsg) {
    if (this.state.status === 'online') this.raw(m);
    else this.queue.push(m);
  }

  clearError() {
    this.set({ error: null });
  }

  // lobby
  create(rules: Partial<Rules>) { this.send({ t: 'create', rules }); }
  join(code: string) { this.send({ t: 'join', code }); }
  quick(variant?: VariantId) { this.send({ t: 'quick', variant }); }
  leave() { this.send({ t: 'leave' }); this.set({ room: null, view: null }); }
  addBot() { this.send({ t: 'addBot' }); }
  removeBot(seat: number) { this.send({ t: 'removeBot', seat }); }
  start() { this.send({ t: 'start' }); }

  // table
  act(a: Action) { this.send({ t: 'act', action: a }); }
  next() { this.send({ t: 'next' }); }
  chat(text: string) { this.send({ t: 'chat', text }); }
  emote(id: string) { this.send({ t: 'emote', id }); }

  dispose() {
    this.closed = true;
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    try {
      this.raw({ t: 'leave' });
      this.ws?.close();
    } catch {
      /* ignore */
    }
  }
}
