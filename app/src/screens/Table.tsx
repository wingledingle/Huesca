import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  Action, countsOf, faanValue, GameEvent, KINDS, Meld, PlayerView, shanten, Tile as T, tileNameEn, tileNameZh,
} from '@pm/engine';
import { buzz, sfx } from '../audio';
import { Modal } from '../components/Modal';
import { Portrait } from '../components/Portrait';
import { tableSkin } from '../data/skins';
import type { Controller, SeatMeta, TableState } from '../net/controller';
import type { MatchStats } from '../app';
import { Tile } from '../tiles/Tile';

const WIND_ZH = ['東', '南', '西', '北'];
const WIND_EN = ['East', 'South', 'West', 'North'];
const EMOTE_ICON: Record<string, string> = { bow: '🙏', laugh: '😂', angry: '😤', peach: '🍑', cloud: '☁️', cudgel: '🥢' };

interface Props {
  ctl: Controller;
  tableSkin: string;
  title: string;
  subtitle?: string;
  onExit: () => void;
  onMatchEnd: (v: PlayerView, stats: MatchStats) => void;
}

interface Shout {
  rel: number;
  text: string;
  zh: string;
  key: number;
}

export function Table({ ctl, tableSkin: tableId, title, subtitle, onExit, onMatchEnd }: Props) {
  const [st, setSt] = useState<TableState>(ctl.state);
  const [sel, setSel] = useState<number | null>(null);
  const [chowPick, setChowPick] = useState(false);
  const [menu, setMenu] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [shouts, setShouts] = useState<Shout[]>([]);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const youRef = useRef(0);
  const stats = useRef<{ seen: Set<number>; s: MatchStats }>({ seen: new Set(), s: { handsWon: 0, tsumoWins: 0, bestFaan: 0 } });

  useEffect(() => ctl.subscribe(setSt), [ctl]);

  useEffect(
    () =>
      ctl.onEvents((evs: GameEvent[]) => {
        const you = youRef.current;
        const rel = (s: number) => (s - you + 4) % 4;
        for (const e of evs) {
          if (e.t === 'discard') sfx('clack');
          else if (e.t === 'draw' && e.seat === you) sfx('draw');
          else if (e.t === 'claim') {
            sfx('claim');
            buzz();
            const zh = { pung: '碰', kong: '槓', chow: '吃' }[e.kind];
            pushShout({ rel: rel(e.seat), text: e.kind.toUpperCase(), zh, key: Math.random() });
          } else if (e.t === 'selfKong') {
            sfx('claim');
            pushShout({ rel: rel(e.seat), text: 'KONG', zh: '槓', key: Math.random() });
          } else if (e.t === 'flower') {
            sfx('coin');
          } else if (e.t === 'win') {
            if (e.seat === you) { sfx('win'); buzz(true); } else sfx('gong');
            pushShout({ rel: rel(e.seat), text: e.selfDraw ? 'SELF-DRAWN!' : 'MAHJONG!', zh: e.selfDraw ? '自摸' : '食糊', key: Math.random() });
          } else if (e.t === 'exhausted') {
            sfx('lose');
          }
        }
      }),
    [ctl],
  );

  function pushShout(s: Shout) {
    setShouts((xs) => [...xs.slice(-3), s]);
    setTimeout(() => setShouts((xs) => xs.filter((x) => x.key !== s.key)), 1400);
  }

  useEffect(() => {
    if (!st.deadline) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [st.deadline]);

  const v = st.view;
  if (v) youRef.current = v.you;

  // clear selection when it is no longer valid
  useEffect(() => {
    setChowPick(false);
    if (v?.phase !== 'handOver') setReady(false);
  }, [v?.eventSeq, v?.phase]);

  // tally my wins once per hand
  useEffect(() => {
    if (!v || v.phase !== 'handOver' || !v.result) return;
    const t = stats.current;
    if (t.seen.has(v.handNo)) return;
    t.seen.add(v.handNo);
    if (v.result.winner === v.you) {
      t.s.handsWon++;
      if (v.result.from === null) t.s.tsumoWins++;
      t.s.bestFaan = Math.max(t.s.bestFaan, v.result.score?.faan ?? 0);
    }
  }, [v?.phase, v?.handNo]);

  const me = v?.seats[v.you];
  const L = v?.legal;
  const myHand = me?.hand ?? [];
  const drawn = v && v.drawnTileId !== null ? myHand.find((t) => t.id === v.drawnTileId) ?? null : null;
  const restHand = drawn ? myHand.filter((t) => t !== drawn) : myHand;
  const selValid = sel !== null && myHand.some((t) => t.id === sel);

  const waits = useMemo(() => {
    if (!me?.hand) return [];
    const tiles = me.hand.filter((t) => !(selValid && L?.discard && t.id === sel));
    if (tiles.length % 3 !== 1) return [];
    const c = countsOf(tiles.map((t) => t.k));
    const out: string[] = [];
    for (let i = 0; i < 34; i++) {
      if (c[i] >= 4) continue;
      c[i]++;
      if (shanten(c, me.melds.length) === -1) out.push(KINDS[i]);
      c[i]--;
    }
    return out;
  }, [me?.hand, me?.melds.length, sel, selValid, L?.discard]);

  if (!v || !me || !L) {
    return (
      <div class="table" style={feltStyle(tableId)}>
        <div class="center-msg">
          <div class="spinner" /> {st.status === 'offline' ? 'Reconnecting…' : 'Shuffling the tiles…'}
          <button class="btn ghost" onClick={onExit}>Leave</button>
        </div>
      </div>
    );
  }

  const you = v.you;
  const seatAt = (rel: number) => (you + rel) % 4;
  const meta = (seat: number): SeatMeta => st.seats[seat] ?? { name: v.seats[seat].name, avatar: 'wukong', isBot: true, connected: true };
  const myTurn = L.discard;
  const claimTime = L.pass;
  const secsLeft = st.deadline ? Math.max(0, Math.ceil((st.deadline - now) / 1000)) : null;

  function tapTile(t: T) {
    if (!L!.discard) {
      setSel(sel === t.id ? null : t.id);
      sfx('select');
      return;
    }
    if (sel === t.id) {
      ctl.act({ type: 'discard', tileId: t.id });
      setSel(null);
    } else {
      setSel(t.id);
      sfx('select');
    }
  }

  function act(a: Action) {
    buzz();
    ctl.act(a);
    setSel(null);
    setChowPick(false);
  }

  const isWaiting = (seat: number) => v.waitingOn.includes(seat) && v.phase !== 'handOver';

  const lastDiscardId = v.lastDiscard?.tile.id;

  const renderPond = (rel: number, cls: string) => {
    const seat = seatAt(rel);
    return (
      <div class={`pond ${cls}`}>
        {v.seats[seat].discards.map((t) => (
          <Tile key={t.id} tile={t} size="pond" fresh={t.id === lastDiscardId} glow={t.id === lastDiscardId && claimTime} />
        ))}
      </div>
    );
  };

  const renderMelds = (melds: Meld[], size: 'meld' | 'mini') => (
    <div class="melds">
      {melds.map((m, i) => (
        <div class="meld" key={i}>
          {m.tiles.map((t, j) => (
            <Tile key={t.id} tile={t} size={size} back={t.k === 'back' || (m.concealed && (j === 0 || j === 3) && melds === me.melds)} />
          ))}
        </div>
      ))}
    </div>
  );

  const renderFlowers = (fl: T[]) =>
    fl.length ? (
      <div class="flowers">
        {fl.map((t) => <Tile key={t.id} tile={t} size="mini" />)}
      </div>
    ) : null;

  const renderOpp = (rel: number) => {
    const seat = seatAt(rel);
    const s = v.seats[seat];
    const m = meta(seat);
    const em = st.emotes.filter((x) => x.seat === seat && now - x.at < 3000).slice(-1)[0];
    return (
      <div class={`opp opp-${rel}`}>
        <div class="opp-head">
          <Portrait id={m.avatar} size={34} active={isWaiting(seat)} dim={!m.connected} />
          <div class="opp-info">
            <div class="opp-name">{s.name}</div>
            <div class="opp-pts">
              <span class={`wind${seat === v.dealer ? ' dealer' : ''}`}>{WIND_ZH[s.seatWind]}</span>
              {s.points}
            </div>
          </div>
          {em && <div class="emote-bubble">{EMOTE_ICON[em.id] ?? '❔'}</div>}
        </div>
        <div class="opp-hand">
          {s.hand
            ? s.hand.map((t) => <Tile key={t.id} tile={t} size="mini" />)
            : Array.from({ length: s.handCount }, (_, i) => <Tile key={i} size="mini" back />)}
        </div>
        {renderMelds(s.melds, 'mini')}
        {renderFlowers(s.flowers)}
      </div>
    );
  };

  const turnRel = v.phase === 'turn' ? (v.turn - you + 4) % 4 : -1;

  const actionButtons = () => {
    const btns: preact.JSX.Element[] = [];
    if (L.tsumo) btns.push(<button class="act act-win" onClick={() => act({ type: 'tsumo' })}><b>自摸</b><small>Self-Draw Win</small></button>);
    if (L.ron) btns.push(<button class="act act-win" onClick={() => act({ type: 'ron' })}><b>食糊</b><small>Mahjong!</small></button>);
    if (L.kong) btns.push(<button class="act act-kong" onClick={() => act({ type: 'kong' })}><b>槓</b><small>Kong</small></button>);
    for (const k of L.selfKongs) btns.push(<button class="act act-kong" onClick={() => act({ type: 'selfKong', kind: k })}><b>槓</b><small>Kong {tileNameZh(k)}</small></button>);
    if (L.pung) btns.push(<button class="act act-pung" onClick={() => act({ type: 'pung' })}><b>碰</b><small>Pung</small></button>);
    if (L.chows.length) {
      btns.push(
        <button class="act act-chow" onClick={() => (L.chows.length === 1 ? act({ type: 'chow', kinds: L.chows[0] }) : setChowPick(true))}>
          <b>吃</b><small>Chow</small>
        </button>,
      );
    }
    if (L.pass) btns.push(<button class="act act-pass" onClick={() => act({ type: 'pass' })}><b>過</b><small>Pass</small></button>);
    return btns;
  };

  const btns = actionButtons();
  const myEmote = st.emotes.filter((x) => x.seat === you && now - x.at < 3000).slice(-1)[0];

  return (
    <div class="table" style={feltStyle(tableId)}>
      {/* top bar */}
      <div class="tb-top">
        <button class="btn icon" onClick={() => setMenu(true)} aria-label="Menu">☰</button>
        <div class="tb-info">
          <span class="pill">{WIND_ZH[v.roundWind]}圈 {WIND_EN[v.roundWind]} Round</span>
          <span class="pill">Hand {Math.min(v.handNo + 1, v.rules.hands)}/{v.rules.hands}</span>
          <span class="pill">Wall {v.wallCount}</span>
          {v.rules.minFaan > 0 && <span class="pill dim">Min {v.rules.minFaan} faan</span>}
        </div>
        <div class="tb-title">
          <div>{title}</div>
          {subtitle && <small>{subtitle}</small>}
        </div>
        {st.mode === 'online' && (
          <button class="btn icon" onClick={() => setChatOpen(true)} aria-label="Chat">
            💬{st.chat.length > 0 && <i class="dot" />}
          </button>
        )}
      </div>

      {/* middle */}
      <div class="tb-mid">
        {renderOpp(3)}
        <div class="tb-center">
          {renderOpp(2)}
          <div class="ponds">
            {renderPond(3, 'pond-side')}
            <div class="pond-col">
              {renderPond(2, 'pond-mid')}
              <div class="compass">
                {[0, 1, 2, 3].map((rel) => (
                  <span class={`cw cw-${rel}${turnRel === rel ? ' on' : ''}${seatAt(rel) === v.dealer ? ' dealer' : ''}`}>
                    {WIND_ZH[v.seats[seatAt(rel)].seatWind]}
                  </span>
                ))}
                <span class="cw-center">{v.wallCount}</span>
              </div>
              {renderPond(0, 'pond-mid')}
            </div>
            {renderPond(1, 'pond-side')}
          </div>
        </div>
        {renderOpp(1)}
      </div>

      {/* bottom: my hand */}
      <div class="tb-bottom">
        <div class="me-info">
          <Portrait id={meta(you).avatar} size={38} active={isWaiting(you)} />
          <div class="me-pts">
            <span class={`wind${you === v.dealer ? ' dealer' : ''}`}>{WIND_ZH[me.seatWind]}</span>
            {me.points}
          </div>
          {secsLeft !== null && isWaiting(you) && <div class={`timer${secsLeft <= 5 ? ' low' : ''}`}>{secsLeft}</div>}
          {myEmote && <div class="emote-bubble">{EMOTE_ICON[myEmote.id]}</div>}
        </div>
        <div class="hand">
          {restHand.map((t) => (
            <Tile key={t.id} tile={t} size="hand" selected={sel === t.id} onClick={() => tapTile(t)} />
          ))}
          {drawn && <Tile key={drawn.id} tile={drawn} size="hand" drawn selected={sel === drawn.id} onClick={() => tapTile(drawn)} />}
        </div>
        <div class="me-melds">
          {renderMelds(me.melds, 'meld')}
          {renderFlowers(me.flowers)}
        </div>

        <div class="hints">
          {myTurn && !selValid && v.phase === 'turn' && <span class="hint pulse">Your turn — tap a tile to discard</span>}
          {myTurn && selValid && <span class="hint">Tap again to discard {tileNameEn(myHand.find((t) => t.id === sel)!.k)}</span>}
          {waits.length > 0 && (
            <span class="hint waits">
              {selValid && myTurn ? 'Then waiting on' : 'Ready! Waiting on'}
              {waits.map((k) => <Tile key={k} k={k} size="mini" />)}
            </span>
          )}
        </div>

        {btns.length > 0 && <div class="actions">{btns}</div>}
      </div>

      {/* shouts */}
      {shouts.map((s) => (
        <div key={s.key} class={`shout shout-${s.rel}`}>
          <b>{s.zh}</b>
          <small>{s.text}</small>
        </div>
      ))}

      {chowPick && (
        <Modal onClose={() => setChowPick(false)}>
          <h3>Which chow?</h3>
          <div class="chow-pick">
            {L.chows.map((c) => (
              <button class="chow-opt" onClick={() => act({ type: 'chow', kinds: c })}>
                {c.map((k) => <Tile k={k} size="meld" />)}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {v.phase === 'handOver' && v.result && (
        <HandResultView
          v={v}
          meta={meta}
          ready={ready}
          secsLeft={st.mode === 'online' ? secsLeft : null}
          onNext={() => {
            setReady(true);
            ctl.next();
          }}
        />
      )}

      {v.phase === 'matchOver' && <MatchOverView v={v} meta={meta} onContinue={() => onMatchEnd(v, stats.current.s)} />}

      {menu && (
        <Modal onClose={() => setMenu(false)}>
          <h3>Paused</h3>
          <div class="emote-row">
            {Object.entries(EMOTE_ICON).map(([id, ic]) => (
              <button class="btn icon big" onClick={() => { ctl.emote(id); setMenu(false); }}>{ic}</button>
            ))}
          </div>
          <div class="col gap">
            <button class="btn" onClick={() => setMenu(false)}>Resume</button>
            <button class="btn danger" onClick={onExit}>{st.mode === 'online' ? 'Leave table' : 'Quit match'}</button>
          </div>
        </Modal>
      )}

      {chatOpen && (
        <Modal onClose={() => setChatOpen(false)}>
          <h3>Table Talk</h3>
          <div class="chat-log scroll">
            {st.chat.length === 0 && <p class="dim">No messages yet.</p>}
            {st.chat.map((c) => (
              <div class="chat-line"><b>{c.name}:</b> {c.text}</div>
            ))}
          </div>
          <form
            class="row gap"
            onSubmit={(e) => {
              e.preventDefault();
              if (chatText.trim()) ctl.chat(chatText.trim());
              setChatText('');
            }}
          >
            <input class="input" value={chatText} maxLength={140} onInput={(e) => setChatText((e.target as HTMLInputElement).value)} placeholder="Say something…" />
            <button class="btn" type="submit">Send</button>
          </form>
          <div class="emote-row">
            {Object.entries(EMOTE_ICON).map(([id, ic]) => (
              <button class="btn icon big" onClick={() => ctl.emote(id)}>{ic}</button>
            ))}
          </div>
        </Modal>
      )}

      {st.error && st.mode === 'online' && <div class="toast" onClick={() => (ctl as unknown as { clearError?: () => void }).clearError?.()}>{st.error}</div>}
    </div>
  );
}

function feltStyle(id: string) {
  const t = tableSkin(id);
  return { '--felt': t.felt, '--rim': t.rim, '--accent': t.accent, '--felt-text': t.text } as Record<string, string>;
}

function HandResultView({ v, meta, onNext, ready, secsLeft }: { v: PlayerView; meta: (s: number) => SeatMeta; onNext: () => void; ready: boolean; secsLeft: number | null }) {
  const r = v.result!;
  const w = r.winner;
  const last = v.handNo + 1 >= v.rules.hands;
  return (
    <div class="overlay">
      <div class="result-card">
        {w === null ? (
          <div class="result-head">
            <div class="big-zh">流局</div>
            <div>
              <h2>Exhaustive Draw</h2>
              <p class="dim">The wall ran dry. No one wins this hand.</p>
            </div>
          </div>
        ) : (
          <>
            <div class="result-head">
              <Portrait id={meta(w).avatar} size={56} />
              <div>
                <h2>{w === v.you ? 'You win!' : `${v.seats[w].name} wins`}</h2>
                <p class="dim">
                  {r.from === null ? '自摸 Self-drawn' : `食糊 on ${r.from === v.you ? 'your' : v.seats[r.from].name + '\u2019s'} discard`}
                  {r.winTile && <> — winning tile <Tile k={r.winTile} size="mini" /></>}
                </p>
              </div>
            </div>
            <div class="result-hand">
              {r.hands[w].map((t) => <Tile key={t.id} tile={t} size="meld" glow={t.k === r.winTile} />)}
              {r.melds[w].map((m, i) => (
                <div class="meld" key={i}>{m.tiles.map((t) => <Tile key={t.id} tile={t} size="meld" />)}</div>
              ))}
              {r.flowers[w].map((t) => <Tile key={t.id} tile={t} size="mini" />)}
            </div>
            {r.score && (
              <div class="faan-list">
                {r.score.items.map((it) => (
                  <div class="faan-item">
                    <span class="zh">{it.zh}</span> {it.en} <b>{it.faan} faan</b>
                  </div>
                ))}
                <div class="faan-total">
                  Total <b>{r.score.faan} faan</b> {r.score.limit && <span class="limit">LIMIT</span>} · {faanValue(r.score.faan)} pts {r.from === null ? 'from each player' : 'paid double by discarder'}
                </div>
              </div>
            )}
          </>
        )}
        <div class="deltas">
          {[0, 1, 2, 3].map((s) => (
            <div class={`delta${s === v.you ? ' me' : ''}`}>
              <Portrait id={meta(s).avatar} size={26} />
              <span class="nm">{v.seats[s].name}</span>
              <span class={r.delta[s] > 0 ? 'pos' : r.delta[s] < 0 ? 'neg' : ''}>{r.delta[s] > 0 ? '+' : ''}{r.delta[s]}</span>
              <span class="dim">{v.seats[s].points}</span>
            </div>
          ))}
        </div>
        <button class="btn primary" disabled={ready} onClick={onNext}>
          {ready ? 'Waiting for others…' : last ? 'Final standings' : 'Next hand'}
          {secsLeft !== null && ` (${secsLeft})`}
        </button>
      </div>
    </div>
  );
}

const PLACE = ['1st', '2nd', '3rd', '4th'];
const PLACE_ZH = ['狀元', '榜眼', '探花', '進士'];

function MatchOverView({ v, meta, onContinue }: { v: PlayerView; meta: (s: number) => SeatMeta; onContinue: () => void }) {
  const order = v.standings ?? [0, 1, 2, 3];
  return (
    <div class="overlay">
      <div class="result-card">
        <h2 class="center">Match Complete</h2>
        <div class="standings">
          {order.map((s, i) => (
            <div class={`standing p${i}${s === v.you ? ' me' : ''}`}>
              <span class="place">{PLACE[i]}<small>{PLACE_ZH[i]}</small></span>
              <Portrait id={meta(s).avatar} size={36} />
              <span class="nm">{v.seats[s].name}</span>
              <b>{v.seats[s].points}</b>
            </div>
          ))}
        </div>
        <button class="btn primary" onClick={onContinue}>Continue</button>
      </div>
    </div>
  );
}
