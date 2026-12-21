import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  Action, countsOf, faanValue, GameEvent, idx, KINDS, Meld, PlayerView, ScoreResult, Tile as T, tileNameEn, tileNameZh, variantOf, waitsOf, WinRecord,
} from '@pm/engine';
import { buzz, sfx } from '../audio';
import { Modal } from '../components/Modal';
import { Portrait } from '../components/Portrait';
import { tableSkin } from '../data/skins';
import type { Controller, SeatMeta, TableState } from '../net/controller';
import type { MatchStats } from '../app';
import { Tile } from '../tiles/Tile';
import { TipPopup } from '../components/TipPopup';
import { bark, BarkEvent } from '../data/barks';
import { Coin } from '../components/Icon';
import { Framed } from '../components/Framed';
import { Glossary } from '../components/Glossary';
import { tipsNow, type TipOut } from '../data/tips';
import { BohrTracker, dangerOf, Feedback, gradeCall, gradeDiscard, underThreat, unseen } from '../bohr';
import { getProfile, updateProfile, useProfile } from '../store';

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
  /** painted effect sprites to burst behind the shout */
  fx?: ('sparkle' | 'flame' | 'lightning' | 'cloud')[];
}

interface Bark {
  seat: number;
  text: string;
  key: number;
}

export function Table({ ctl, tableSkin: tableId, title, subtitle, onExit, onMatchEnd }: Props) {
  const [st, setSt] = useState<TableState>(ctl.state);
  const [sel, setSel] = useState<number | null>(null);
  const [chowPick, setChowPick] = useState(false);
  const [riichiMode, setRiichiMode] = useState(false);
  const [menu, setMenu] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [shouts, setShouts] = useState<Shout[]>([]);
  const [barks, setBarks] = useState<Bark[]>([]);
  const seatsRef = useRef(ctl.state.seats);
  const [ready, setReady] = useState(false);
  const prof = useProfile();
  const bohr = prof.settings.bohr;
  const level = prof.bohr.level;
  const [tip, setTip] = useState<(TipOut & { at: number }) | null>(null);
  const tipClosedAt = useRef(-1e9);
  const [gloss, setGloss] = useState<string | null>(null);
  const [fb, setFb] = useState<Feedback | null>(null);
  const tracker = useRef(new BohrTracker());
  const firstView = useRef(true);
  const oppClaimed = useRef<number | null>(null);
  const oppRiichi = useRef<number | null>(null);
  const turnStart = useRef<number | null>(null);
  const claimStart = useRef<number | null>(null);
  const handCounted = useRef(-1);
  const matchSaved = useRef(false);
  const [now, setNow] = useState(Date.now());
  const youRef = useRef(0);
  const stats = useRef<{ seen: Set<number>; s: MatchStats }>({ seen: new Set(), s: { handsWon: 0, tsumoWins: 0, bestFaan: 0 } });

  useEffect(() => ctl.subscribe((x) => { seatsRef.current = x.seats; setSt(x); }), [ctl]);

  function say(seat: number, e: BarkEvent, chance = 1) {
    if (seat === youRef.current || Math.random() > chance) return;
    const m = seatsRef.current[seat];
    const text = bark(m?.avatar ?? '', e);
    if (!text) return;
    const b = { seat, text, key: Math.random() };
    setBarks((xs) => [...xs.filter((x) => x.seat !== seat), b]);
    setTimeout(() => setBarks((xs) => xs.filter((x) => x.key !== b.key)), 2800);
  }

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
            pushShout({ rel: rel(e.seat), text: e.kind.toUpperCase(), zh, key: Math.random(), fx: e.kind === 'kong' ? ['flame'] : ['cloud'] });
            if (e.seat !== you) oppClaimed.current = e.seat;
            say(e.seat, 'claim', 0.55);
          } else if (e.t === 'selfKong') {
            sfx('claim');
            pushShout({ rel: rel(e.seat), text: 'KONG', zh: '槓', key: Math.random(), fx: ['flame'] });
          } else if (e.t === 'riichi') {
            sfx('claim');
            buzz();
            pushShout({ rel: rel(e.seat), text: 'RIICHI!', zh: '立直', key: Math.random(), fx: ['lightning'] });
            if (e.seat !== you) oppRiichi.current = e.seat;
            say(e.seat, 'riichi');
          } else if (e.t === 'flower') {
            sfx('coin');
          } else if (e.t === 'win') {
            if (e.seat === you) { sfx('win'); buzz(true); } else sfx('gong');
            pushShout({ rel: rel(e.seat), text: e.selfDraw ? 'SELF-DRAWN!' : 'MAHJONG!', zh: e.selfDraw ? '自摸' : '食糊', key: Math.random(), fx: ['sparkle', e.selfDraw ? 'flame' : 'lightning'] });
            say(e.seat, e.selfDraw ? 'tsumo' : e.from === you ? 'dealtIn' : 'win');
          } else if (e.t === 'deal') {
            const opp = [1, 2, 3].map((r) => (you + r) % 4)[Math.floor(Math.random() * 3)];
            setTimeout(() => say(opp, 'start', 0.7), 600);
          } else if (e.t === 'exhausted') {
            sfx('lose');
          }
        }
      }),
    [ctl],
  );

  function pushShout(s: Shout) {
    setShouts((xs) => [...xs.slice(-3), s]);
    setTimeout(() => setShouts((xs) => xs.filter((x) => x.key !== s.key)), s.fx?.includes('sparkle') ? 2000 : 1400);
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
    setRiichiMode(false);
    if (v?.phase !== 'handOver') setReady(false);
  }, [v?.eventSeq, v?.phase]);

  // tally my wins once per hand
  useEffect(() => {
    if (!v || v.phase !== 'handOver' || !v.result) return;
    const t = stats.current;
    if (t.seen.has(v.handNo)) return;
    t.seen.add(v.handNo);
    for (const w of v.result.wins) {
      if (w.seat !== v.you) continue;
      t.s.handsWon++;
      if (w.from === null) t.s.tsumoWins++;
      t.s.bestFaan = Math.max(t.s.bestFaan, w.score.faan);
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
    if (me.voidSuit && me.voidSuit !== '?' && tiles.some((t) => t.k[0] === me.voidSuit)) return [];
    const c = countsOf(tiles.map((t) => t.k));
    return waitsOf(c, me.melds.length, variantOf(v!.variant).shape).map((i) => KINDS[i]);
  }, [me?.hand, me?.melds.length, sel, selValid, L?.discard]);

  // ---- coaching notes: one at a time, about the real tiles, never pausing play
  useEffect(() => {
    if (!v || !getProfile().settings.tips) return;
    const un = unseen(v);
    const now = tipsNow({
      v, waits, unseen: (k) => un[idx(k)], firstView: firstView.current,
      oppClaim: oppClaimed.current, oppRiichi: oppRiichi.current, bohrFlash: !!fb,
    });
    firstView.current = false;
    oppClaimed.current = null;
    oppRiichi.current = null;
    // a note about a decision goes away once that decision is gone
    if (tip && !['welcome', 'layout', 'opp-claim', 'riichi-opp', 'bohr-intro', 'result-win', 'result-draw', 'flower', 'bloody'].includes(tip.id)
        && !now.some((t) => t.id === tip.id)) { closeTip(); return; }
    if (tip || performance.now() - tipClosedAt.current < 2500) return;
    const seen = new Set(getProfile().seenTips);
    const next = now.find((t) => !seen.has(t.id));
    if (!next) return;
    updateProfile((p) => ({ seenTips: [...p.seenTips, next.id] }));
    setTip({ ...next, at: performance.now() });
  }, [v?.eventSeq, v?.phase, waits.length, !!fb]);

  // informational notes fade on their own
  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(closeTip, 9000 + tip.body.length * 25);
    return () => clearTimeout(t);
  }, [tip]);

  // spotlight what the note is about
  useEffect(() => {
    if (!tip?.target) return;
    let el: Element | null = null;
    const t = setTimeout(() => { el = document.querySelector(tip.target!); el?.classList.add('tip-spot'); }, 50);
    return () => { clearTimeout(t); el?.classList.remove('tip-spot'); };
  }, [tip, v?.eventSeq]);

  function closeTip() {
    setTip(null);
    tipClosedAt.current = performance.now();
  }

  // ---- Bohr mode: reaction timing, deal-ins, session save
  useEffect(() => {
    if (!v) return;
    if (v.legal.discard && turnStart.current === null) turnStart.current = performance.now();
    if (!v.legal.discard) turnStart.current = null;
    if ((v.legal.pass || v.legal.tsumo) && claimStart.current === null) claimStart.current = performance.now();
    if (!v.legal.pass && !v.legal.tsumo) claimStart.current = null;
    if (v.phase === 'handOver' && v.result && handCounted.current !== v.handNo) {
      handCounted.current = v.handNo;
      if (bohr) for (const w of v.result.wins) if (w.from === v.you) tracker.current.dealtIn();
    }
    if (v.phase === 'matchOver' && !matchSaved.current) {
      matchSaved.current = true;
      if (bohr) tracker.current.finish();
    }
  }, [v?.eventSeq, v?.phase]);

  useEffect(() => {
    if (!fb) return;
    const t = setTimeout(() => setFb(null), fb.grade === 2 ? 1300 : 3200);
    return () => clearTimeout(t);
  }, [fb]);

  const showFeedback = (f: Feedback | null) => {
    if (!f || !bohr || level >= 2) return;
    setFb(f);
    if (f.grade === 0) sfx('lose');
  };

  const liveCounts = useMemo(() => (v && bohr && level === 0 ? unseen(v) : null), [v?.eventSeq, bohr, level]);
  const threatOn = !!v && bohr && level === 0 && underThreat(v);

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

  const canDiscard = (t: T) =>
    !!L!.discard && (!L!.discardable || L!.discardable.includes(t.id)) && (!riichiMode || L!.riichi.includes(t.id));

  function tapTile(t: T) {
    if (!L!.discard) {
      setSel(sel === t.id ? null : t.id);
      sfx('select');
      return;
    }
    if (!canDiscard(t)) {
      sfx('select');
      return;
    }
    if (sel === t.id) {
      if (bohr) {
        const rt = turnStart.current !== null ? performance.now() - turnStart.current : null;
        const f = L!.discardable && L!.discardable.length === 1 ? null : gradeDiscard(v!, t.id);
        tracker.current.record(f, rt, false);
        showFeedback(f);
      }
      ctl.act(riichiMode ? { type: 'riichi', tileId: t.id } : { type: 'discard', tileId: t.id });
      setSel(null);
      setRiichiMode(false);
    } else {
      setSel(t.id);
      sfx('select');
    }
  }

  function act(a: Action) {
    if (bohr && a.type !== 'void') {
      const rt = claimStart.current !== null ? performance.now() - claimStart.current : null;
      const f = gradeCall(v!, a);
      tracker.current.record(f, rt, true);
      showFeedback(f);
    }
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
          <Tile key={t.id} tile={t} size="pond" fresh={t.id === lastDiscardId} glow={t.id === lastDiscardId && claimTime} sideways={t.id === v.seats[seat].riichiTileId} />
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
          <Portrait id={m.avatar} size={38} active={isWaiting(seat)} dim={!m.connected} />
          <div class="opp-info">
            <div class="opp-name">{s.name}</div>
            <div class="opp-pts">
              <span class={`wind${seat === v.dealer ? ' dealer' : ''}`}>{WIND_ZH[s.seatWind]}</span>
              {s.points}
            </div>
            <SeatBadges s={s} />
          </div>
          {em && <div class="emote-bubble">{EMOTE_ICON[em.id] ?? '❔'}</div>}
          {barks.filter((b) => b.seat === seat).map((b) => <div class={`bark bark-${rel}`} key={b.key}>{b.text}</div>)}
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
    if (L.discard && L.riichi.length > 0) {
      btns.push(
        <button class={`act act-riichi${riichiMode ? ' on' : ''}`} onClick={() => { setRiichiMode(!riichiMode); setSel(null); sfx('select'); }}>
          <b>立直</b><small>{riichiMode ? 'Cancel' : 'Riichi'}</small>
        </button>,
      );
    }
    if (L.tsumo) btns.push(<button class="act act-win" onClick={() => act({ type: 'tsumo' })}><b>自摸</b><small>Self-Draw Win</small></button>);
    if (L.ron) btns.push(<button class="act act-win" onClick={() => act({ type: 'ron' })}><b>{v.variant === 'riichi' ? '榮' : '食糊'}</b><small>{v.variant === 'riichi' ? 'Ron' : 'Mahjong!'}</small></button>);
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
          {v.rules.minFaan > 0 && v.variant !== 'riichi' && <span class="pill dim">Min {v.rules.minFaan} {variantOf(v.variant).unit}</span>}
          {v.doraIndicators.length > 0 && (
            <span class="pill dora" title="Dora indicators: the tile after each one is a bonus tile">
              Dora {v.doraIndicators.map((t) => <Tile key={t.id} tile={t} size="mini" />)}
            </span>
          )}
          {(v.riichiSticks > 0 || v.honba > 0) && <span class="pill dim">立{v.riichiSticks} · 本{v.honba}</span>}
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
          <Portrait id={meta(you).avatar} size={42} active={isWaiting(you)} />
          <div class="me-pts">
            <span class={`wind${you === v.dealer ? ' dealer' : ''}`}>{WIND_ZH[me.seatWind]}</span>
            {me.points}
          </div>
          <SeatBadges s={me} />
          {secsLeft !== null && isWaiting(you) && <div class={`timer${secsLeft <= 5 ? ' low' : ''}`}>{secsLeft}</div>}
          {myEmote && <div class="emote-bubble">{EMOTE_ICON[myEmote.id]}</div>}
        </div>
        <div class="hand">
          {restHand.map((t) => (
            <Tile key={t.id} tile={t} size="hand" selected={sel === t.id} dim={myTurn && !canDiscard(t)} glow={riichiMode && canDiscard(t)} onClick={() => tapTile(t)}
              count={liveCounts ? liveCounts[idx(t.k)] : undefined} danger={threatOn && dangerOf(t.k, v) >= 0.9} />
          ))}
          {drawn && <Tile key={drawn.id} tile={drawn} size="hand" drawn selected={sel === drawn.id} dim={myTurn && !canDiscard(drawn)} glow={riichiMode && canDiscard(drawn)} onClick={() => tapTile(drawn)}
            count={liveCounts ? liveCounts[idx(drawn.k)] : undefined} danger={threatOn && dangerOf(drawn.k, v) >= 0.9} />}
        </div>
        <div class="me-melds">
          {renderMelds(me.melds, 'meld')}
          {renderFlowers(me.flowers)}
        </div>

        <div class="hints">
          {me.won && <span class="hint">You've won this hand. The others play on to the last.</span>}
          {riichiMode && <span class="hint pulse">Riichi: pick a glowing tile to discard sideways</span>}
          {myTurn && !riichiMode && !selValid && v.phase === 'turn' && (
            <span class="hint pulse">
              {me.voidSuit && L.discardable ? `Discard your ${SUIT_EN[me.voidSuit] ?? ''} tiles first (void suit)` : me.riichiTileId !== null ? 'In riichi: discard the drawn tile, or win' : 'Your turn — tap a tile to discard'}
            </span>
          )}
          {me.furiten && waits.length > 0 && <span class="hint warn">Furiten: you discarded a winning tile, so you can only win by self-draw</span>}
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
          {s.fx?.map((f, i) => <img class={`fx fx-${f} fx-${i}`} src={`art/ui/${f}.webp`} alt="" draggable={false} />)}
          <b>{s.zh}</b>
          <small>{s.text}</small>
        </div>
      ))}

      {fb && (
        <div class={`bohr-fb g${fb.grade}`} key={fb.key}>
          {fb.grade === 2 ? <b>✓</b> : <span>{fb.text}</span>}
          {fb.better && <Tile k={fb.better} size="mini" />}
        </div>
      )}
      {bohr && <div class="bohr-tag" title="Bohr mode">Bohr mode · {['counts shown', 'notes only', 'no help'][level]}</div>}
      {bohr && level === 0 && (
        <div class="bohr-legend">
          <span><i class="lg-num">3</i> = copies of that tile you haven't seen yet</span>
          {threatOn && <span><i class="lg-red" /> = could hand someone the win</span>}
        </div>
      )}

      {tip && !gloss && (
        <TipPopup
          key={tip.id}
          tip={tip}
          onDone={closeTip}
          onTerm={(id) => setGloss(id)}
          onDisable={() => { updateProfile((p) => ({ settings: { ...p.settings, tips: false } })); closeTip(); }}
        />
      )}
      {gloss && (
        <Modal onClose={() => setGloss(null)} wide>
          <Glossary focus={gloss} compact />
        </Modal>
      )}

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

      {L.chooseVoid && <VoidPicker hand={myHand} onPick={(suit) => act({ type: 'void', suit })} />}
      {v.phase === 'void' && !L.chooseVoid && <div class="center-banner">Waiting for others to choose their void suit…</div>}

      {v.phase === 'handOver' && v.result && (
        <HandResultView
          bohr={bohr ? tracker.current.hand : null}
          v={v}
          meta={meta}
          ready={ready}
          secsLeft={st.mode === 'online' ? secsLeft : null}
          onNext={() => {
            tracker.current.resetHand();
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
            <button class="btn" onClick={() => { setMenu(false); setGloss('win'); }}>Glossary</button>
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

const SUIT_EN: Record<string, string> = { m: 'Characters', p: 'Dots', s: 'Bamboo' };
const SUIT_ZH: Record<string, string> = { m: '萬', p: '筒', s: '條' };

function SeatBadges({ s }: { s: PlayerView['seats'][number] }) {
  return (
    <span class="badges">
      {s.riichiTileId !== null && <span class="badge riichi" title="Declared riichi">立直</span>}
      {s.voidSuit && <span class="badge void" title={s.voidSuit === '?' ? 'Void suit chosen' : `Void suit: ${SUIT_EN[s.voidSuit]}`}>缺{s.voidSuit === '?' ? '?' : SUIT_ZH[s.voidSuit]}</span>}
      {s.won && <span class="badge won" title="Already won this hand">胡</span>}
    </span>
  );
}

function VoidPicker({ hand, onPick }: { hand: T[]; onPick: (suit: string) => void }) {
  const counts = (['m', 'p', 's'] as const).map((x) => hand.filter((t) => t.k[0] === x).length);
  const best = counts.indexOf(Math.min(...counts));
  return (
    <div class="overlay soft">
      <div class="result-card void-card">
        <h2>Choose your void suit 定缺</h2>
        <p class="dim">In Sichuan you must win with at most two suits. Pick one suit to throw away; you must discard those tiles before anything else. Usually you pick the suit you hold fewest of.</p>
        <div class="void-opts">
          {(['m', 'p', 's'] as const).map((x, i) => (
            <button class={`void-opt${i === best ? ' best' : ''}`} onClick={() => onPick(x)}>
              <span class="zh">{SUIT_ZH[x]}</span>
              <b>{SUIT_EN[x]}</b>
              <small>{counts[i]} in hand{i === best ? ' · fewest' : ''}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function unitOf(v: PlayerView, sc: ScoreResult | null) {
  return sc?.unit ?? variantOf(v.variant).unit;
}

function WinBlock({ v, w, meta }: { v: PlayerView; w: WinRecord; meta: (s: number) => SeatMeta }) {
  const r = v.result!;
  const sc = w.score;
  const unit = unitOf(v, sc);
  const gain = w.delta[w.seat];
  return (
    <div class="win-block">
      <div class="result-head">
        <Portrait id={meta(w.seat).avatar} size={50} />
        <div>
          <h2>{w.seat === v.you ? 'You win!' : `${v.seats[w.seat].name} wins`}</h2>
          <p class="dim">
            {w.from === null ? '自摸 Self-drawn' : `${v.variant === 'riichi' ? '榮 Ron' : '食糊'} on ${w.from === v.you ? 'your' : v.seats[w.from].name + '\u2019s'} discard`}
            {w.winTile && <> — winning tile <Tile k={w.winTile} size="mini" /></>}
          </p>
        </div>
      </div>
      <div class="result-hand">
        {r.hands[w.seat].map((t) => <Tile key={t.id} tile={t} size="meld" glow={t.k === w.winTile} />)}
        {r.melds[w.seat].map((m, i) => (
          <div class="meld" key={i}>{m.tiles.map((t) => <Tile key={t.id} tile={t} size="meld" />)}</div>
        ))}
        {r.flowers[w.seat].map((t) => <Tile key={t.id} tile={t} size="mini" />)}
      </div>
      <div class="faan-list">
        {sc.items.map((it) => (
          <div class="faan-item">
            <span class="zh">{it.zh}</span> {it.en} <b>{it.faan} {unit}</b>
          </div>
        ))}
        <div class="faan-total">
          Total <b>{sc.yakuman ? `${sc.yakuman > 1 ? sc.yakuman + '× ' : ''}Yakuman` : `${sc.faan} ${unit}`}</b>
          {sc.fu ? <> · {sc.fu} fu</> : null}
          {sc.limitName && <span class="limit">{sc.limitName}</span>}
          {!sc.limitName && sc.limit && <span class="limit">LIMIT</span>}
          {' · '}
          {v.variant === 'hk' ? `${faanValue(sc.faan)} pts ${w.from === null ? 'from each player' : 'paid double by discarder'}` : `+${gain} pts`}
        </div>
      </div>
    </div>
  );
}

function HandResultView({ v, meta, onNext, ready, secsLeft, bohr }: { v: PlayerView; meta: (s: number) => SeatMeta; onNext: () => void; ready: boolean; secsLeft: number | null; bohr: BohrTracker['hand'] | null }) {
  const r = v.result!;
  const last = v.handNo + 1 >= v.rules.hands;
  const kongPay = r.kongDelta.some((x) => x !== 0);
  return (
    <div class="overlay">
      <div class="result-card">
        {r.wins.length === 0 ? (
          <div class="result-head">
            <div class="big-zh">流局</div>
            <div>
              <h2>Exhaustive Draw</h2>
              <p class="dim">The wall ran dry before anyone won.</p>
              {r.tenpai && (
                <p class="dim">
                  Ready (tenpai): {r.tenpai.some(Boolean) ? r.tenpai.map((t, i) => (t ? v.seats[i].name : null)).filter(Boolean).join(', ') : 'nobody'}
                  {r.drawDelta && v.variant === 'riichi' && ' · players who were not ready pay those who were.'}
                  {r.drawDelta && v.variant === 'sichuan' && ' · players still holding a void-suit tile, or not ready, pay the rest.'}
                </p>
              )}
            </div>
          </div>
        ) : (
          r.wins.map((w) => <WinBlock v={v} w={w} meta={meta} />)
        )}
        {kongPay && <p class="dim small">Includes kong payments made during the hand.</p>}
        {bohr && bohr.n > 0 && (
          <div class="bohr-sum">
            <b>Bohr</b> {bohr.best} of {bohr.n} moves matched the strongest play
            {bohr.rt.length > 0 && <> · avg {(bohr.rt.reduce((a, b) => a + b, 0) / bohr.rt.length / 1000).toFixed(1)}s per discard</>}
            {bohr.dealIn > 0 && <> · your discard won a hand for someone {bohr.dealIn}×</>}
          </div>
        )}
        <div class="deltas">
          {[0, 1, 2, 3].map((s) => (
            <div class={`delta${s === v.you ? ' me' : ''}`}>
              <Portrait id={meta(s).avatar} size={26} />
              <span class="nm">{v.seats[s].name}</span>
              <span class={r.delta[s] > 0 ? 'pos' : r.delta[s] < 0 ? 'neg' : ''}>{r.delta[s] > 0 ? '+' : ''}{r.delta[s]}</span>
              <span class="dim"><Coin /> {v.seats[s].points}</span>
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
        <div class="scroll-title"><h2>Match Complete</h2></div>
        {order[0] !== undefined && (
          <div class="champ">
            <Framed id={meta(order[0]).avatar} h={70} />
            <div><small class="dim">Winner</small><b>{v.seats[order[0]].name}</b></div>
          </div>
        )}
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
