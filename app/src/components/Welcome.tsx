import { useState } from 'preact/hooks';
import { updateProfile } from '../store';

/** First-launch questions: tutorial popups and Bohr mode. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const [tips, setTips] = useState(true);
  const [bohr, setBohr] = useState(false);
  const finish = () => {
    updateProfile((p) => ({ onboarded: true, settings: { ...p.settings, tips, bohr } }));
    onDone();
  };
  return (
    <div class="modal-bg">
      <div class="modal wide welcome">
        <h2>Welcome, pilgrim</h2>
        <p class="dim">Two quick choices before you start. You can change both any time in Settings.</p>
        <div class="welcome-q">
          <div>
            <b>Show tutorial popups?</b>
            <p class="dim small">The first time something new happens in a match (your first discard, your first chance to claim, a new term, a new variant), a short note explains it, with links to the glossary. Each note shows once.</p>
          </div>
          <div class="seg">
            <button class={tips ? 'on' : ''} onClick={() => setTips(true)}>Yes</button>
            <button class={!tips ? 'on' : ''} onClick={() => setTips(false)}>No</button>
          </div>
        </div>
        <div class="welcome-q">
          <div>
            <b>Turn on Bohr mode?</b>
            <p class="dim small">Trains your instincts while you play. Nothing is shown on screen. After you throw a tile, if a stronger one was in your hand it glows for a moment. As your throws start matching it, the glow fades out.</p>
          </div>
          <div class="seg">
            <button class={bohr ? 'on' : ''} onClick={() => setBohr(true)}>On</button>
            <button class={!bohr ? 'on' : ''} onClick={() => setBohr(false)}>Off</button>
          </div>
        </div>
        <button class="btn primary" onClick={finish}>Start</button>
      </div>
    </div>
  );
}
