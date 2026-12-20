// Rule variants: what differs between Hong Kong, Riichi, Sichuan and Taiwanese mahjong.
import { ShapeOpts } from './hand';
import type { TileSetOpts } from './tiles';

export type VariantId = 'hk' | 'riichi' | 'sichuan' | 'taiwan';

export interface VariantDef {
  id: VariantId;
  name: string;
  zh: string;
  region: string;
  tagline: string;
  /** what the scoring unit is called */
  unit: 'faan' | 'han' | 'fan' | 'tai';
  handSize: number;
  shape: ShapeOpts;
  tiles: Partial<TileSetOpts>;
  /** tiles left unplayed at the end of the wall (dead wall / reserve) */
  reserve: number;
  /** tiles set aside for dora indicators (Riichi) */
  indicators: number;
  allowChow: boolean;
  flowers: boolean;
  riichi: boolean;
  voidSuit: boolean;
  /** play continues after a win until three players have won (血战到底) */
  bloody: boolean;
  /** several players may win on the same discard */
  multiRon: boolean;
  /** match length counted in dealer rotations (Riichi East/South rounds) rather than hands */
  endByRotation: boolean;
  defaults: { hands: number; minFaan: number; startPoints: number };
  handOptions: [number, string][];
  minFaanOptions: [number, string][];
  /** short rules summary shown in menus */
  summary: string[];
}

export const VARIANTS: Record<VariantId, VariantDef> = {
  hk: {
    id: 'hk', name: 'Hong Kong', zh: '廣東牌', region: 'Hong Kong & Guangdong', tagline: 'The classic Cantonese game: fast, flowers, faan.',
    unit: 'faan', handSize: 13, shape: { sets: 4, sevenPairs: true, orphans: true }, tiles: { bonus: true, honors: true },
    reserve: 0, indicators: 0, allowChow: true, flowers: true, riichi: false, voidSuit: false, bloody: false, multiRon: false, endByRotation: false,
    defaults: { hands: 4, minFaan: 1, startPoints: 2000 },
    handOptions: [[1, '1'], [4, '4'], [8, '8'], [16, '16']],
    minFaanOptions: [[0, '0'], [1, '1'], [3, '3']],
    summary: [
      '144 tiles including 8 flowers & seasons.',
      'Four sets and a pair. Chow from the player on your left; pung, kong and win from anyone.',
      'Hands are scored in faan (番). Tables set a minimum faan to win.',
      'Self-draw: everyone pays. Discard win: the discarder pays double.',
    ],
  },
  riichi: {
    id: 'riichi', name: 'Japanese Riichi', zh: '立直麻雀', region: 'Japan', tagline: 'Declare riichi, chase yaku, flip dora.',
    unit: 'han', handSize: 13, shape: { sets: 4, sevenPairs: true, orphans: true }, tiles: { bonus: false, honors: true, redFives: true },
    reserve: 4, indicators: 10, allowChow: true, flowers: false, riichi: true, voidSuit: false, bloody: false, multiRon: false, endByRotation: true,
    defaults: { hands: 4, minFaan: 1, startPoints: 25000 },
    handOptions: [[1, '1 hand'], [4, 'East (4)'], [8, 'Hanchan (8)']],
    minFaanOptions: [[1, '1 han']],
    summary: [
      '136 tiles, three red fives (bonus dora). No flowers.',
      'Every win needs at least one yaku (scoring pattern). Dora add han but are not yaku.',
      'With a closed, ready hand you may declare RIICHI (1,000 pts): +1 han, but your hand is locked.',
      'Furiten: you cannot win on a discard if any of your waits is in your own discard pile.',
      'Score = han & fu → points table. Exhaustive draw: ready hands collect 3,000 from the rest.',
    ],
  },
  sichuan: {
    id: 'sichuan', name: 'Sichuan Bloody Battle', zh: '血戰到底', region: 'Sichuan & mainland China', tagline: 'No honors, no chows, void a suit, fight to the last.',
    unit: 'fan', handSize: 13, shape: { sets: 4, sevenPairs: true, orphans: false }, tiles: { bonus: false, honors: false },
    reserve: 0, indicators: 0, allowChow: false, flowers: false, riichi: false, voidSuit: true, bloody: true, multiRon: true, endByRotation: false,
    defaults: { hands: 4, minFaan: 0, startPoints: 1000 },
    handOptions: [[1, '1'], [4, '4'], [8, '8']],
    minFaanOptions: [[0, 'None']],
    summary: [
      '108 tiles: only characters, dots and bamboo.',
      'At the start each player VOIDS one suit (定缺) and must throw all of it away before winning.',
      'No chows — only pung and kong. Kongs pay out immediately (刮風下雨).',
      'A win doesn\'t end the hand: winners step out and the rest play on until three have won (血戰到底).',
      'Several players can win on one discard. Fan double the payout, capped at 5.',
    ],
  },
  taiwan: {
    id: 'taiwan', name: 'Taiwanese 16-Tile', zh: '台灣十六張', region: 'Taiwan', tagline: 'Sixteen tiles, five sets, and every tai counts.',
    unit: 'tai', handSize: 16, shape: { sets: 5, sevenPairs: false, orphans: false }, tiles: { bonus: true, honors: true },
    reserve: 16, indicators: 0, allowChow: true, flowers: true, riichi: false, voidSuit: false, bloody: false, multiRon: false, endByRotation: false,
    defaults: { hands: 4, minFaan: 0, startPoints: 2000 },
    handOptions: [[1, '1'], [4, '4'], [8, '8'], [16, '16']],
    minFaanOptions: [[0, 'None'], [1, '1'], [2, '2']],
    summary: [
      '144 tiles with flowers. You hold 16 tiles and need FIVE sets and a pair.',
      'The last 16 tiles of the wall are never drawn.',
      'Payment = base + tai (台). Dealer involvement adds a tai.',
      'Chow from the left only; pung, kong and win from anyone.',
    ],
  },
};

export const VARIANT_LIST: VariantDef[] = [VARIANTS.hk, VARIANTS.riichi, VARIANTS.sichuan, VARIANTS.taiwan];
export const variantOf = (id: string | undefined): VariantDef => VARIANTS[(id as VariantId) ?? 'hk'] ?? VARIANTS.hk;
