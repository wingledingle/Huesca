import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { PlayerView, rulesFor, VARIANTS } from '@pm/engine';
import { App as CapApp } from '@capacitor/app';
import { sfx } from './audio';
import { installMusicUnlock, setMood } from './music';
import { character } from './data/characters';
import { tileSkin } from './data/skins';
import { Chapter, CHAPTERS } from './data/story';
import type { Controller } from './net/controller';
import { LocalController } from './net/local';
import { OnlineController } from './net/online';
import { Dialogue } from './screens/Dialogue';
import { Welcome } from './components/Welcome';
import { Home, Nav } from './screens/Home';
import { HowTo } from './screens/HowTo';
import { Online } from './screens/Online';
import { QuickConfig, QuickPlay } from './screens/QuickPlay';
import { Settings } from './screens/Settings';
import { Story } from './screens/Story';
import { Table } from './screens/Table';
import { Wardrobe } from './screens/Wardrobe';
import { getProfile, updateProfile, useProfile } from './store';

export interface MatchStats {
  handsWon: number;
  tsumoWins: number;
  bestFaan: number;
}

type Screen =
  | { s: 'home' }
  | { s: 'story' }
  | { s: 'quick' }
  | { s: 'online' }
  | { s: 'wardrobe' }
  | { s: 'howto' }
  | { s: 'settings' }
  | { s: 'intro'; ch: Chapter }
  | { s: 'outro'; ch: Chapter; won: boolean }
  | { s: 'table'; ctl: Controller; title: string; subtitle?: string; table: string; ch?: Chapter; quick?: QuickConfig };

const PLACE_PEACHES = [30, 15, 8, 3];

export function App() {
  const p = useProfile();
  const [screen, setScreen] = useState<Screen>({ s: 'home' });
  const [toast, setToast] = useState<string | null>(null);
  const backRef = useRef<() => void>(() => {});

  const skin = tileSkin(p.tileSkin);
  const rootStyle = useMemo(
    () =>
      ({
        '--tile-face': skin.face, '--tile-edge': skin.edge, '--tile-back': skin.back, '--tile-back-edge': skin.backEdge,
        '--tile-border': skin.border, '--tile-glow': skin.glow ?? 'transparent',
      }) as Record<string, string>,
    [skin],
  );

  useEffect(() => installMusicUnlock(), []);
  useEffect(() => {
    setMood(screen.s === 'table' ? 'table' : screen.s === 'intro' || screen.s === 'outro' || screen.s === 'story' ? 'story' : 'menu');
  }, [screen.s]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Android hardware back button
  useEffect(() => {
    const h = CapApp.addListener('backButton', () => backRef.current());
    return () => void h.then((x) => x.remove()).catch(() => {});
  }, []);

  const home = () => setScreen({ s: 'home' });

  const startChapter = (ch: Chapter) => setScreen({ s: 'intro', ch });

  const playChapter = (ch: Chapter) => {
    const ctl = new LocalController(
      ch.opponents.map((o) => ({ name: character(o.id).name, avatar: o.id, profile: o.profile })),
      { hands: ch.hands, minFaan: ch.minFaan, flowers: true },
    );
    setScreen({ s: 'table', ctl, title: `${ch.num}. ${ch.title}`, subtitle: goalShort(ch), table: ch.table, ch });
  };

  const startQuick = (cfg: QuickConfig) => {
    const ctl = new LocalController(
      cfg.opponents.map((o) => ({ name: character(o.id).name, avatar: o.id, profile: o.profile })),
      rulesFor(cfg.variant, { hands: cfg.hands, minFaan: cfg.minFaan, flowers: cfg.flowers }),
    );
    setScreen({ s: 'table', ctl, title: `Quick Play · ${VARIANTS[cfg.variant].name}`, table: getProfile().tableSkin, quick: cfg });
  };

  const award = (v: PlayerView, stats: MatchStats, extra = 0) => {
    const place = (v.standings ?? [0, 1, 2, 3]).indexOf(v.you);
    const handPeaches = stats.handsWon * 5;
    const total = PLACE_PEACHES[place] + handPeaches + extra;
    updateProfile((x) => ({
      peaches: x.peaches + total,
      stats: {
        played: x.stats.played + 1,
        won: x.stats.won + (place === 0 ? 1 : 0),
        handsWon: x.stats.handsWon + stats.handsWon,
        bestFaan: Math.max(x.stats.bestFaan, stats.bestFaan),
      },
    }));
    sfx('coin');
    return { place, total };
  };

  const onMatchEnd = (scr: Extract<Screen, { s: 'table' }>, v: PlayerView, stats: MatchStats) => {
    scr.ctl.dispose();
    if (scr.ch) {
      const ch = scr.ch;
      const won = goalMet(ch, v, stats);
      const first = won && !getProfile().storyDone.includes(ch.id);
      const { total } = award(v, stats, won ? (first ? ch.reward : Math.round(ch.reward / 4)) : 0);
      if (won) {
        updateProfile((x) => ({ storyDone: x.storyDone.includes(ch.id) ? x.storyDone : [...x.storyDone, ch.id] }));
        setToast(`Chapter cleared! +${total} peaches${first && ch.unlocks ? ' · Unlocked: ' + ch.unlocks.join(', ') : ''}`);
      } else {
        setToast(`Goal not met. +${total} peaches for your efforts.`);
      }
      setScreen({ s: 'outro', ch, won });
    } else {
      const { place, total } = award(v, stats);
      setToast(`${['1st', '2nd', '3rd', '4th'][place]} place · +${total} peaches`);
      setScreen(scr.quick ? { s: 'quick' } : { s: 'home' });
    }
  };

  // back-button behaviour
  backRef.current = () => {
    if (screen.s === 'home') void CapApp.exitApp().catch(() => {});
    else if (screen.s === 'table') return; // use in-game menu
    else if (screen.s === 'intro' || screen.s === 'outro') setScreen({ s: 'story' });
    else home();
  };

  let body: preact.JSX.Element;
  switch (screen.s) {
    case 'home':
      body = <Home go={(n: Nav) => setScreen({ s: n } as Screen)} />;
      break;
    case 'story':
      body = <Story onBack={home} onPlay={startChapter} />;
      break;
    case 'intro':
      body = (
        <Dialogue
          key={`intro-${screen.ch.id}`}
          lines={screen.ch.intro}
          table={screen.ch.table}
          scene={screen.ch.id}
          card={{ zh: screen.ch.zh, title: screen.ch.title, num: screen.ch.num }}
          heading={`Chapter ${screen.ch.num} · ${screen.ch.zh} · ${screen.ch.title}`}
          onDone={() => playChapter(screen.ch)}
          onSkip={() => playChapter(screen.ch)}
        />
      );
      break;
    case 'outro': {
      const ch = screen.ch;
      const isFinal = ch.id === CHAPTERS[CHAPTERS.length - 1].id;
      body = (
        <Dialogue
          key={`outro-${ch.id}-${screen.won}`}
          lines={screen.won ? ch.win : ch.lose}
          table={ch.table}
          scene={ch.id}
          heading={screen.won ? (isFinal ? 'The Journey Is Complete' : 'Victory') : 'Defeat'}
          onDone={() => setScreen({ s: 'story' })}
        />
      );
      break;
    }
    case 'quick':
      body = <QuickPlay onBack={home} onStart={startQuick} />;
      break;
    case 'online':
      body = <OnlineFlow onBack={home} onSettings={() => setScreen({ s: 'settings' })} award={award} setToast={setToast} />;
      break;
    case 'wardrobe':
      body = <Wardrobe onBack={home} />;
      break;
    case 'howto':
      body = <HowTo onBack={home} />;
      break;
    case 'settings':
      body = <Settings onBack={home} />;
      break;
    case 'table': {
      const scr = screen;
      body = (
        <Table
          key={String(scr.title) + scr.table}
          ctl={scr.ctl}
          tableSkin={scr.table}
          title={scr.title}
          subtitle={scr.subtitle}
          onExit={() => {
            scr.ctl.dispose();
            setScreen(scr.ch ? { s: 'story' } : scr.quick ? { s: 'quick' } : { s: 'home' });
          }}
          onMatchEnd={(v, stats) => onMatchEnd(scr, v, stats)}
        />
      );
      break;
    }
  }

  return (
    <div class="app" style={rootStyle}>
      {body}
      {!p.onboarded && <Welcome onDone={() => {}} />}
      {toast && <div class="toast top" onClick={() => setToast(null)}>{toast}</div>}
      <div class="rotate-hint">
        <div class="big-zh">轉</div>
        <p>Turn your device sideways to play.</p>
      </div>
    </div>
  );
}

function OnlineFlow({ onBack, onSettings, award, setToast }: {
  onBack: () => void; onSettings: () => void;
  award: (v: PlayerView, s: MatchStats) => { place: number; total: number };
  setToast: (s: string) => void;
}) {
  const ctl = useMemo(() => new OnlineController(getProfile().settings.server), []);
  const [st, setSt] = useState(ctl.state);
  useEffect(() => ctl.subscribe(setSt), [ctl]);
  useEffect(() => () => ctl.dispose(), [ctl]);

  if (st.room && st.view && st.room.status !== 'lobby') {
    return (
      <Table
        ctl={ctl}
        tableSkin={getProfile().tableSkin}
        title={st.room.isPublic ? 'Quick Match' : `Room ${st.room.code}`}
        onExit={() => ctl.leave()}
        onMatchEnd={(v, stats) => {
          const { place, total } = award(v, stats);
          setToast(`${['1st', '2nd', '3rd', '4th'][place]} place online · +${total} peaches`);
          ctl.set({ view: null });
        }}
      />
    );
  }
  return <Online ctl={ctl} onBack={onBack} onSettings={onSettings} />;
}

function goalShort(ch: Chapter) {
  const g = ch.goal;
  switch (g.type) {
    case 'first': return 'Goal: finish 1st';
    case 'survive': return `Goal: keep ≥ ${g.points} pts`;
    case 'wins': return `Goal: win ${g.n} hands`;
    case 'tsumo': return `Goal: win by self-draw`;
    case 'points': return `Goal: reach ${g.points} pts`;
  }
}

export function goalMet(ch: Chapter, v: PlayerView, stats: MatchStats) {
  const g = ch.goal;
  const me = v.seats[v.you];
  const place = (v.standings ?? [0, 1, 2, 3]).indexOf(v.you);
  switch (g.type) {
    case 'first': return place === 0;
    case 'survive': return me.points >= g.points;
    case 'wins': return stats.handsWon >= g.n;
    case 'tsumo': return stats.tsumoWins >= g.n;
    case 'points': return me.points >= g.points;
  }
}
