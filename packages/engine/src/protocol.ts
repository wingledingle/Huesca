import type { VariantId } from './variants';
// Wire protocol shared by the app and the multiplayer server.
import type { Action, GameEvent, PlayerView, Rules } from './game';

export const PROTOCOL_VERSION = 1;

export interface SeatInfo {
  kind: 'human' | 'bot' | 'empty';
  name: string;
  avatar: string;
  connected: boolean;
  ready: boolean;
  isHost: boolean;
}

export interface RoomInfo {
  code: string;
  isPublic: boolean;
  status: 'lobby' | 'playing' | 'ended';
  rules: Rules;
  seats: SeatInfo[];
  mySeat: number;
  /** quick-match rooms auto start at this time (ms epoch) */
  autoStartAt: number | null;
}

export type ClientMsg =
  | { t: 'hello'; v: number; clientId: string; name: string; avatar: string }
  | { t: 'create'; rules: Partial<Rules> }
  | { t: 'join'; code: string }
  | { t: 'quick'; variant?: VariantId }
  | { t: 'leave' }
  | { t: 'addBot' }
  | { t: 'removeBot'; seat: number }
  | { t: 'start' }
  | { t: 'act'; action: Action }
  | { t: 'next' }
  | { t: 'chat'; text: string }
  | { t: 'emote'; id: string }
  | { t: 'ping' };

export type ServerMsg =
  | { t: 'welcome'; clientId: string }
  | { t: 'room'; room: RoomInfo }
  | { t: 'view'; view: PlayerView; events: { seq: number; e: GameEvent }[]; deadline: number | null; serverNow: number }
  | { t: 'chat'; seat: number; name: string; text: string }
  | { t: 'emote'; seat: number; id: string }
  | { t: 'left' }
  | { t: 'error'; msg: string }
  | { t: 'pong' };

export const EMOTES = ['bow', 'laugh', 'angry', 'peach', 'cloud', 'cudgel'] as const;
