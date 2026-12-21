// Background music: Chinese instrumental recordings from Wikimedia Commons (see public/music/CREDITS.md).
import { getProfile } from './store';

export type Mood = 'menu' | 'story' | 'table';

export const TRACKS: Record<string, { title: string; zh: string; by: string; license: string; url: string }> = {
  yangguan: { title: 'Three Variations on Yang Pass', zh: '陽關三疊', by: 'Guqin, Charles R. Tsua', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Guqin-Yangguan_Sandie.ogg' },
  zuiyu: { title: 'Drunken Fisherman\'s Evening Song', zh: '醉漁唱晚', by: 'Guqin, Charles R. Tsua', license: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Guqin-Zuiyu_Changwan.ogg' },
  moon: { title: 'The Moon Reflected on the Second Spring', zh: '二泉映月', by: 'Erhu, Zhang Peijian (comp. Abing)', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:%E4%BA%8C%E6%B3%89%E6%98%A0%E6%9C%88.ogg' },
  river: { title: 'River', zh: '江河水', by: 'Erhu, Zhang Peijian', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:%E6%B1%9F%E6%B2%B3%E6%B0%B4.ogg' },
  chain: { title: 'Interlocking Rings', zh: '連環扣', by: 'Gaohu, Cantonese music', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:%E8%BF%9E%E7%8E%AF%E6%89%A3.ogg' },
  rain: { title: 'Rain on the Banana Leaves', zh: '雨打芭蕉', by: 'Gaohu, Cantonese music', license: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:%E9%9B%A8%E6%89%93%E8%8A%AD%E8%95%89.ogg' },
};

const PLAYLISTS: Record<Mood, string[]> = {
  menu: ['yangguan', 'zuiyu'],
  story: ['moon', 'river'],
  table: ['chain', 'rain', 'zuiyu'],
};

let el: HTMLAudioElement | null = null;
let mood: Mood | null = null;
let idx = 0;
let unlocked = false;
let fade: ReturnType<typeof setInterval> | null = null;

const vol = () => getProfile().settings.music ?? 0.5;

function audio() {
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
    el.addEventListener('ended', () => {
      if (!mood) return;
      idx = (idx + 1) % PLAYLISTS[mood].length;
      start();
    });
  }
  return el;
}

function start() {
  if (!mood || !unlocked || vol() <= 0) return;
  const a = audio();
  const id = PLAYLISTS[mood][idx];
  const src = `music/${id}.ogg`;
  if (!a.src.endsWith(src)) a.src = src;
  a.volume = 0;
  void a.play().catch(() => {});
  ramp(vol());
}

function ramp(target: number, then?: () => void) {
  if (fade) clearInterval(fade);
  const a = audio();
  fade = setInterval(() => {
    const d = target - a.volume;
    if (Math.abs(d) < 0.03) {
      a.volume = Math.max(0, Math.min(1, target));
      if (fade) clearInterval(fade);
      fade = null;
      then?.();
    } else a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(d) * 0.03));
  }, 40);
}

/** Switch to the playlist for this mood, crossfading out the old one. */
export function setMood(m: Mood) {
  if (m === mood) return;
  mood = m;
  idx = Math.floor(Math.random() * PLAYLISTS[m].length);
  if (!el || el.paused) return start();
  ramp(0, start);
}

/** Re-apply the volume setting (call after settings change). */
export function refreshMusic() {
  const a = audio();
  if (vol() <= 0) return ramp(0, () => a.pause());
  if (a.paused) start();
  else ramp(vol());
}

/** Browsers and WebViews only allow audio after a user gesture. */
export function installMusicUnlock() {
  const go = () => {
    if (unlocked) return;
    unlocked = true;
    start();
    window.removeEventListener('pointerdown', go);
  };
  window.addEventListener('pointerdown', go);
  document.addEventListener('visibilitychange', () => {
    if (!el) return;
    if (document.hidden) el.pause();
    else if (unlocked && vol() > 0) void el.play().catch(() => {});
  });
}
