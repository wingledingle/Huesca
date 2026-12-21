import WebSocket from 'ws';
import { decide } from '@pm/engine';
const URL = process.env.SERVER ?? 'ws://localhost:8080';
function mk(name: string, onRoom: (ws: WebSocket, m: any) => void) {
  const ws = new WebSocket(URL);
  const st: any = { ws, done: false, hands: 0 };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', v: 1, clientId: 'test-' + name + '-0001', name, avatar: 'wukong' })));
  ws.on('message', (raw) => {
    const m = JSON.parse(String(raw));
    if (m.t === 'welcome') onRoom(ws, m);
    if (m.t === 'room') { st.room = m.room; if (m.room.status === 'ended') st.done = true; }
    if (m.t === 'error') console.log(name, 'ERR', m.msg);
    if (m.t === 'view') {
      const v = m.view;
      if (v.phase === 'handOver' && st.lastHand !== v.handNo) { st.lastHand = v.handNo; st.hands++; console.log(name, 'hand over', v.result.winner, v.result.score?.faan, v.seats.map((s: any) => s.points)); ws.send(JSON.stringify({ t: 'next' })); }
      const key = v.eventSeq + v.phase + JSON.stringify(v.legal);
      if (st.key === key) return; st.key = key;
      const a = decide(v, { personality: 'balanced', skill: 2 });
      if (a) setTimeout(() => ws.send(JSON.stringify({ t: 'act', action: a })), 50);
    }
  });
  return st;
}
const A = mk('Alice', (ws) => ws.send(JSON.stringify({ t: 'create', rules: { hands: 1, variant: process.env.VARIANT ?? 'hk' } })));
setTimeout(() => {
  const code = A.room.code; console.log('room', code);
  const B = mk('Bob', (ws) => ws.send(JSON.stringify({ t: 'join', code })));
  setTimeout(() => { console.log('seats', A.room.seats.map((s: any) => s.kind + ':' + s.name)); A.ws.send(JSON.stringify({ t: 'start' })); }, 500);
  const iv = setInterval(() => { if (A.done && B.done) { console.log('MATCH DONE', A.hands, B.hands); process.exit(0); } }, 200);
}, 500);
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 170000);
