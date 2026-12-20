import { useState } from 'preact/hooks';
import type { BotProfile, Personality } from '@pm/engine';
import { Portrait } from '../components/Portrait';
import { TopBar } from '../components/TopBar';
import { CHARACTERS } from '../data/characters';
import { STYLE } from './Story';
import { useProfile } from '../store';

export interface QuickConfig {
  hands: number;
  minFaan: number;
  flowers: boolean;
  opponents: { id: string; profile: BotProfile }[];
}

const ROSTER: { id: string; personality: Personality }[] = [
  { id: 'bajie', personality: 'greedy' },
  { id: 'wujing', personality: 'defensive' },
  { id: 'tang', personality: 'balanced' },
  { id: 'aoguang', personality: 'flush' },
  { id: 'nezha', personality: 'honors' },
  { id: 'erlang', personality: 'balanced' },
  { id: 'redboy', personality: 'trickster' },
  { id: 'ironfan', personality: 'balanced' },
  { id: 'bull', personality: 'greedy' },
  { id: 'bonedemon', personality: 'trickster' },
  { id: 'guanyin', personality: 'defensive' },
  { id: 'buddha', personality: 'balanced' },
];

const SKILLS = ['Novice', 'Adept', 'Master', 'Immortal'];

export function QuickPlay({ onBack, onStart }: { onBack: () => void; onStart: (c: QuickConfig) => void }) {
  const p = useProfile();
  const [hands, setHands] = useState(4);
  const [minFaan, setMinFaan] = useState(1);
  const [flowers, setFlowers] = useState(true);
  const [skill, setSkill] = useState(1);
  const [opps, setOpps] = useState<string[]>(['bajie', 'wujing', 'tang']);

  const toggle = (id: string) => {
    if (opps.includes(id)) setOpps(opps.filter((x) => x !== id));
    else if (opps.length < 3) setOpps([...opps, id]);
    else setOpps([...opps.slice(1), id]);
  };

  return (
    <div class="screen quick">
      <TopBar title="Quick Play" zh="對局" onBack={onBack} />
      <div class="quick-body">
        <div class="panel">
          <h3>Choose three opponents</h3>
          <div class="roster">
            {ROSTER.map((r) => (
              <button class={`roster-item${opps.includes(r.id) ? ' on' : ''}`} onClick={() => toggle(r.id)}>
                <Portrait id={r.id} size={42} />
                <b>{CHARACTERS[r.id].name}</b>
                <small>{STYLE[r.personality]}</small>
              </button>
            ))}
          </div>
        </div>
        <div class="panel settings-panel">
          <h3>Table rules</h3>
          <Choice label="Hands" value={hands} options={[[1, '1'], [4, '4'], [8, '8'], [16, 'Full (16)']]} onChange={setHands} />
          <Choice label="Minimum faan" value={minFaan} options={[[0, 'None'], [1, '1'], [3, '3']]} onChange={setMinFaan} />
          <Choice label="Flowers" value={flowers ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(x) => setFlowers(!!x)} />
          <Choice label="Opponent skill" value={skill} options={SKILLS.map((s, i) => [i, s] as [number, string])} onChange={setSkill} />
          <button
            class="btn primary"
            disabled={opps.length !== 3}
            onClick={() =>
              onStart({
                hands, minFaan, flowers,
                opponents: opps.map((id) => ({ id, profile: { personality: ROSTER.find((r) => r.id === id)!.personality, skill } })),
              })
            }
          >
            {opps.length === 3 ? 'Sit down' : `Pick ${3 - opps.length} more`}
          </button>
          <p class="dim small">Playing as {p.name}. Earn 🍑 peaches for every hand you win.</p>
        </div>
      </div>
    </div>
  );
}

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div class="choice">
      <span>{label}</span>
      <div class="seg">
        {options.map(([v, l]) => (
          <button class={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
        ))}
      </div>
    </div>
  );
}
