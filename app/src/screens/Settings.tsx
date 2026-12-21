import { useState } from 'preact/hooks';
import { Portrait } from '../components/Portrait';
import { TopBar } from '../components/TopBar';
import { PLAYABLE } from '../data/characters';
import { resetProfile, updateProfile, useProfile } from '../store';
import { Choice } from './QuickPlay';
import { refreshMusic, TRACKS } from '../music';
import { BohrPanel } from '../components/BohrPanel';

export function Settings({ onBack }: { onBack: () => void }) {
  const p = useProfile();
  const [name, setName] = useState(p.name);
  const [server, setServer] = useState(p.settings.server);
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (patch: Partial<typeof p.settings>) => updateProfile((x) => ({ settings: { ...x.settings, ...patch } }));

  return (
    <div class="screen settings">
      <TopBar title="Settings" zh="設定" onBack={onBack} />
      <div class="settings-body scroll">
        <div class="panel">
          <h3>Profile</h3>
          <label class="field">
            <span>Name</span>
            <input class="input" value={name} maxLength={20} onInput={(e) => setName((e.target as HTMLInputElement).value)}
              onBlur={() => updateProfile(() => ({ name: name.trim() || 'Pilgrim' }))} />
          </label>
          <div class="field">
            <span>Avatar</span>
            <div class="avatar-grid">
              {PLAYABLE.map((c) => (
                <button class={`avatar-opt${p.avatar === c.id ? ' on' : ''}`} onClick={() => updateProfile(() => ({ avatar: c.id }))} title={c.name}>
                  <Portrait id={c.id} size={40} />
                  <small>{c.name.split(' ')[0]}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div class="panel">
          <h3>Game</h3>
          <Choice label="Sound" value={p.settings.sound ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(v) => set({ sound: !!v })} />
          <Choice label="Tutorial popups" value={p.settings.tips ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(v) => set({ tips: !!v })} />
          <div class="choice">
            <span>Seen tutorials</span>
            <button class="btn small" disabled={p.seenTips.length === 0} onClick={() => updateProfile(() => ({ seenTips: [] }))}>Show them again ({p.seenTips.length})</button>
          </div>
          <Choice label="Bohr mode" value={p.settings.bohr ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(v) => set({ bohr: !!v })} />
          <Choice label="Music" value={p.settings.music} options={[[0, 'Off'], [0.25, 'Low'], [0.5, 'Medium'], [0.9, 'High']]} onChange={(v) => { set({ music: v }); refreshMusic(); }} />
          <Choice label="Vibration" value={p.settings.haptics ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(v) => set({ haptics: !!v })} />
          <Choice label="AI speed" value={p.settings.speed} options={[['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]} onChange={(v) => set({ speed: v })} />
          <Choice label="Tile hints" value={p.settings.hints ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} onChange={(v) => set({ hints: !!v })} />
        </div>
        {p.settings.bohr && <BohrPanel />}
        <div class="panel credits">
          <h3>Music credits</h3>
          <p class="dim small">Recordings from Wikimedia Commons, used under Creative Commons Attribution-ShareAlike licenses. Re-encoded for size.</p>
          {Object.values(TRACKS).map((t) => (
            <div class="credit">
              <b>{t.zh} · {t.title}</b>
              <small>{t.by} · {t.license} · <a href={t.url} target="_blank" rel="noreferrer">source</a></small>
            </div>
          ))}
        </div>
        <div class="panel">
          <h3>Online server</h3>
          <p class="dim small">Address of the Pilgrim's Mahjong server (see server/README). Example: wss://mahjong.example.com or ws://192.168.1.20:8080</p>
          <div class="row gap">
            <input class="input" value={server} onInput={(e) => setServer((e.target as HTMLInputElement).value.trim())} />
            <button class="btn" onClick={() => set({ server })}>Save</button>
          </div>
        </div>
        <div class="panel">
          <h3>Data</h3>
          {confirmReset ? (
            <div class="row gap">
              <span>Erase all progress, peaches and skins?</span>
              <button class="btn danger" onClick={() => { resetProfile(); setConfirmReset(false); }}>Erase</button>
              <button class="btn ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          ) : (
            <button class="btn ghost" onClick={() => setConfirmReset(true)}>Reset progress</button>
          )}
          <p class="dim small">Pilgrim's Mahjong v1.0 · Inspired by Wu Cheng'en's <i>Journey to the West</i>.</p>
        </div>
      </div>
    </div>
  );
}
