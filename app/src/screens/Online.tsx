import { useEffect, useState } from 'preact/hooks';
import { Portrait } from '../components/Portrait';
import { TopBar } from '../components/TopBar';
import type { TableState } from '../net/controller';
import type { OnlineController } from '../net/online';
import { useProfile } from '../store';
import { Choice } from './QuickPlay';
import { VARIANT_LIST, VariantId, VARIANTS } from '@pm/engine';

export function Online({ ctl, onBack, onSettings }: { ctl: OnlineController; onBack: () => void; onSettings: () => void }) {
  const p = useProfile();
  const [st, setSt] = useState<TableState>(ctl.state);
  const [code, setCode] = useState('');
  const [hands, setHands] = useState(4);
  const [minFaan, setMinFaan] = useState(1);
  const [variant, setVariant] = useState<VariantId>('hk');
  const V = VARIANTS[variant];
  const pickVariant = (id: VariantId) => {
    setVariant(id);
    const d = VARIANTS[id];
    setHands(d.handOptions.some(([n]) => n === 4) ? 4 : d.handOptions[0][0]);
    setMinFaan(d.minFaanOptions.some(([n]) => n === 1) ? 1 : d.minFaanOptions[0][0]);
  };
  const [now, setNow] = useState(Date.now());
  useEffect(() => ctl.subscribe(setSt), [ctl]);
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, []);

  const room = st.room;
  const status = (
    <span class={`net net-${st.status}`}>{st.status === 'online' ? '● Online' : st.status === 'connecting' ? '◌ Connecting' : '○ Offline'}</span>
  );

  if (room) {
    const me = room.seats[room.mySeat];
    const isHost = me?.isHost;
    const autoIn = room.autoStartAt ? Math.max(0, Math.ceil((room.autoStartAt - now) / 1000)) : null;
    return (
      <div class="screen online">
        <TopBar title={room.isPublic ? 'Quick Match' : 'Private Room'} zh="群英會" onBack={() => ctl.leave()} right={status} />
        <div class="lobby">
          <div class="room-code">
            {room.isPublic ? (
              <>Finding pilgrims…{autoIn !== null && <b> starting in {autoIn}s</b>}</>
            ) : (
              <>Room code <b class="code">{room.code}</b><small>Share this code with friends</small></>
            )}
          </div>
          <div class="seats">
            {room.seats.map((s, i) => (
              <div class={`seat-card ${s.kind}${i === room.mySeat ? ' me' : ''}`}>
                {s.kind === 'empty' ? (
                  <>
                    <div class="empty-seat">空</div>
                    <small>Open seat</small>
                  </>
                ) : (
                  <>
                    <Portrait id={s.avatar} size={52} dim={!s.connected} />
                    <b>{s.name}</b>
                    <small>{s.kind === 'bot' ? 'AI' : s.isHost ? 'Host' : s.connected ? 'Ready' : 'Away'}</small>
                    {isHost && s.kind === 'bot' && room.status === 'lobby' && (
                      <button class="btn tiny ghost" onClick={() => ctl.removeBot(i)}>Remove</button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
          <div class="row gap center">
            {isHost && !room.isPublic && room.seats.some((s) => s.kind === 'empty') && (
              <button class="btn" onClick={() => ctl.addBot()}>+ Add AI</button>
            )}
            {isHost && (
              <button class="btn primary" onClick={() => ctl.start()}>
                {room.status === 'ended' ? 'Play again' : 'Start'}{room.seats.some((s) => s.kind === 'empty') ? ' (fill with AI)' : ''}
              </button>
            )}
            {!isHost && <span class="dim">Waiting for the host to start…</span>}
            <button class="btn ghost" onClick={() => ctl.leave()}>Leave</button>
          </div>
          <p class="dim small center">
            {VARIANTS[room.rules.variant ?? 'hk'].name} · {room.rules.hands} hands
            {room.rules.minFaan > 0 && ` · min ${room.rules.minFaan} ${VARIANTS[room.rules.variant ?? 'hk'].unit}`}
            {VARIANTS[room.rules.variant ?? 'hk'].flowers && ` · flowers ${room.rules.flowers ? 'on' : 'off'}`}
          </p>
        </div>
        {st.error && <div class="toast" onClick={() => ctl.clearError()}>{st.error}</div>}
      </div>
    );
  }

  return (
    <div class="screen online">
      <TopBar title="Play Online" zh="群英會" onBack={onBack} right={status} />
      <div class="online-body">
        <div class="panel">
          <h3>Variant</h3>
          <div class="variant-pick compact">
            {VARIANT_LIST.map((d) => (
              <button class={`variant-opt${variant === d.id ? ' on' : ''}`} onClick={() => pickVariant(d.id)}>
                <span class="zh">{d.zh}</span>
                <b>{d.name}</b>
              </button>
            ))}
          </div>
        </div>
        <div class="panel">
          <h3>Quick Match</h3>
          <p class="dim">Join a public table. Empty seats are filled by AI after 15 seconds.</p>
          <button class="btn primary big" disabled={st.status !== 'online'} onClick={() => ctl.quick(variant)}>Find a {V.name} table</button>
        </div>
        <div class="panel">
          <h3>Private Room</h3>
          <Choice label="Hands" value={hands} options={V.handOptions} onChange={setHands} />
          {V.minFaanOptions.length > 1 && <Choice label={`Min ${V.unit}`} value={minFaan} options={V.minFaanOptions} onChange={setMinFaan} />}
          <button class="btn" disabled={st.status !== 'online'} onClick={() => ctl.create({ variant, hands, minFaan, flowers: V.flowers })}>Create {V.name} room</button>
          <form class="row gap" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) ctl.join(code); }}>
            <input class="input code-input" maxLength={4} value={code} placeholder="CODE" onInput={(e) => setCode((e.target as HTMLInputElement).value.toUpperCase().replace(/[^A-Z]/g, ''))} />
            <button class="btn" type="submit" disabled={code.length !== 4 || st.status !== 'online'}>Join</button>
          </form>
        </div>
        <div class="panel">
          <h3>You</h3>
          <div class="row gap">
            <Portrait id={p.avatar} size={48} />
            <div>
              <b>{p.name}</b>
              <div class="dim small">Server: {p.settings.server}</div>
            </div>
          </div>
          <button class="btn ghost" onClick={onSettings}>Change name, avatar or server</button>
        </div>
      </div>
      {st.error && <div class="toast" onClick={() => ctl.clearError()}>{st.error}</div>}
    </div>
  );
}
