// Player profile persisted in localStorage.
import { useEffect, useState } from 'preact/hooks';
import { TABLE_SKINS, TILE_SKINS } from './data/skins';

export interface Profile {
  name: string;
  avatar: string;
  clientId: string;
  peaches: number;
  ownedTiles: string[];
  ownedTables: string[];
  tileSkin: string;
  tableSkin: string;
  storyDone: string[];
  stats: { played: number; won: number; handsWon: number; bestFaan: number };
  settings: {
    sound: boolean;
    haptics: boolean;
    speed: 'slow' | 'normal' | 'fast';
    hints: boolean;
    server: string;
    /** background music volume 0..1 (0 = off) */
    music: number;
  };
}

const KEY = 'pilgrims-mahjong-profile-v1';
const DEFAULT_SERVER = (import.meta.env.VITE_DEFAULT_SERVER as string | undefined) ?? 'ws://localhost:8080';

function uuid() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'c-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function fresh(): Profile {
  return {
    name: 'Pilgrim',
    avatar: 'wukong',
    clientId: uuid(),
    peaches: 100,
    ownedTiles: ['ivory'],
    ownedTables: ['mountain'],
    tileSkin: 'ivory',
    tableSkin: 'mountain',
    storyDone: [],
    stats: { played: 0, won: 0, handsWon: 0, bestFaan: 0 },
    settings: { sound: true, haptics: true, speed: 'normal', hints: true, server: DEFAULT_SERVER, music: 0.5 },
  };
}

function load(): Profile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = JSON.parse(raw);
    const f = fresh();
    return { ...f, ...p, stats: { ...f.stats, ...p.stats }, settings: { ...f.settings, ...p.settings } };
  } catch {
    return fresh();
  }
}

let profile = load();
const listeners = new Set<() => void>();

export function getProfile() {
  return profile;
}

export function updateProfile(fn: (p: Profile) => Partial<Profile> | void) {
  const patch = fn(profile);
  profile = { ...profile, ...(patch ?? {}) };
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* storage full / private mode */
  }
  listeners.forEach((l) => l());
}

export function useProfile(): Profile {
  const [, set] = useState(0);
  useEffect(() => {
    const l = () => set((x) => x + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return profile;
}

/** Skins owned either by purchase or by finishing their chapter. */
export function ownsTile(p: Profile, id: string) {
  const s = TILE_SKINS.find((x) => x.id === id);
  if (!s) return false;
  return s.price === 0 && !s.chapter ? true : p.ownedTiles.includes(id) || (!!s.chapter && p.storyDone.includes(s.chapter));
}
export function ownsTable(p: Profile, id: string) {
  const s = TABLE_SKINS.find((x) => x.id === id);
  if (!s) return false;
  return s.price === 0 && !s.chapter ? true : p.ownedTables.includes(id) || (!!s.chapter && p.storyDone.includes(s.chapter));
}

export function resetProfile() {
  const keepId = profile.clientId;
  profile = { ...fresh(), clientId: keepId };
  localStorage.setItem(KEY, JSON.stringify(profile));
  listeners.forEach((l) => l());
}
