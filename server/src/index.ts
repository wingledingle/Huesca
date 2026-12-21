import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { ClientMsg, PROTOCOL_VERSION, ServerMsg } from '@pm/engine';
import { Client, Room, sanitizeRules } from './room';

const PORT = Number(process.env.PORT ?? 8080);
const rooms = new Map<string, Room>();
const clients = new Map<string, Client>();

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
    if (!rooms.has(c)) return c;
  }
}

const http = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, game: "Pilgrim's Mahjong", rooms: rooms.size, players: clients.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: http, maxPayload: 16 * 1024 });

wss.on('connection', (ws: WebSocket) => {
  let client: Client | null = null;
  let alive = true;
  ws.on('pong', () => (alive = true));
  const ping = setInterval(() => {
    if (!alive) return ws.terminate();
    alive = false;
    ws.ping();
  }, 20_000);

  const send = (m: ServerMsg) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  };

  ws.on('message', (raw) => {
    let m: ClientMsg;
    try {
      m = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send({ t: 'pong' });

    if (m.t === 'hello') {
      if (m.v !== PROTOCOL_VERSION) return send({ t: 'error', msg: 'Please update the app to play online.' });
      const id = /^[\w-]{8,64}$/.test(m.clientId) ? m.clientId : crypto.randomUUID();
      const name = String(m.name || 'Pilgrim').slice(0, 20);
      const avatar = String(m.avatar || 'wukong').slice(0, 20);
      const existing = clients.get(id);
      if (existing) {
        existing.send = send;
        existing.name = name;
        existing.avatar = avatar;
        client = existing;
      } else {
        client = { id, name, avatar, send, room: null, lastSeq: 0 };
        clients.set(id, client);
      }
      send({ t: 'welcome', clientId: id });
      // reconnect into a room we were seated at
      for (const r of rooms.values()) {
        if (r.seatOf(id) >= 0) {
          r.join(client);
          break;
        }
      }
      return;
    }
    if (!client) return send({ t: 'error', msg: 'Say hello first.' });
    const c = client;

    switch (m.t) {
      case 'create': {
        if (c.room) c.room.leave(c);
        const r = new Room(newCode(), sanitizeRules(m.rules), false);
        rooms.set(r.code, r);
        r.join(c);
        return;
      }
      case 'join': {
        const code = String(m.code ?? '').toUpperCase().trim();
        const r = rooms.get(code);
        if (!r) return send({ t: 'error', msg: `No room with code ${code}.` });
        if (c.room && c.room !== r) c.room.leave(c);
        const err = r.join(c);
        if (err) send({ t: 'error', msg: err });
        return;
      }
      case 'quick': {
        if (c.room) c.room.leave(c);
        const rules = sanitizeRules({ variant: m.variant });
        let r = [...rooms.values()].find((x) => x.isPublic && x.hasRoom() && x.rules.variant === rules.variant);
        if (!r) {
          r = new Room(newCode(), rules, true);
          rooms.set(r.code, r);
        }
        r.join(c);
        return;
      }
      case 'leave': {
        if (c.room) c.room.leave(c);
        send({ t: 'left' });
        return;
      }
      default:
        if (c.room) c.room.handle(c, m);
    }
  });

  ws.on('close', () => {
    clearInterval(ping);
    if (client && client.send === send) {
      client.room?.disconnect(client);
      if (!client.room) clients.delete(client.id);
    }
  });
});

// garbage collect idle rooms and clients
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (r.humansConnected() === 0 && now - r.lastActivity > 10 * 60_000) {
      r.dispose();
      rooms.delete(code);
    }
  }
  for (const [id, c] of clients) {
    if (!c.room && ![...rooms.values()].some((r) => r.seatOf(id) >= 0)) clients.delete(id);
  }
}, 60_000);

http.listen(PORT, () => {
  console.log(`Pilgrim's Mahjong server listening on :${PORT}`);
});
