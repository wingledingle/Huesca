// Tiny synthesized sound effects (no audio assets needed) + haptics.
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { getProfile } from './store';

let ctx: AudioContext | null = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slide?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, freq = 2500) {
  const c = ac();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.2;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export type Sfx = 'clack' | 'draw' | 'claim' | 'win' | 'lose' | 'tick' | 'gong' | 'select' | 'coin';

export function sfx(s: Sfx) {
  if (!getProfile().settings.sound) return;
  try {
    switch (s) {
      case 'clack': noise(0.07, 0.9, 2200); tone(900, 0.05, 'square', 0.03); break;
      case 'draw': noise(0.04, 0.35, 3500); break;
      case 'select': tone(1200, 0.05, 'sine', 0.05); break;
      case 'claim': noise(0.08, 0.9, 1800); tone(520, 0.15, 'triangle', 0.12); tone(780, 0.2, 'triangle', 0.1, 0.08); break;
      case 'tick': tone(1600, 0.03, 'sine', 0.04); break;
      case 'coin': tone(1320, 0.08, 'sine', 0.08); tone(1760, 0.14, 'sine', 0.08, 0.07); break;
      case 'gong':
        tone(110, 2.2, 'sine', 0.3); tone(165, 1.8, 'sine', 0.15); tone(233, 1.4, 'triangle', 0.06); noise(0.3, 0.4, 600);
        break;
      case 'win':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.09));
        tone(110, 2, 'sine', 0.25, 0.3);
        break;
      case 'lose': [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'sine', 0.1, i * 0.15)); break;
    }
  } catch {
    /* ignore */
  }
}

export function buzz(strong = false) {
  if (!getProfile().settings.haptics) return;
  Haptics.impact({ style: strong ? ImpactStyle.Heavy : ImpactStyle.Light }).catch(() => {
    if (navigator.vibrate) navigator.vibrate(strong ? 40 : 12);
  });
}
