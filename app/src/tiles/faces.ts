// Procedurally drawn tile faces (SVG), coloured per skin. Cached as data URLs.
import { HONOR_ZH, NUM_ZH, TileKind } from '@pm/engine';
import { Ink, SANS, TileSkin } from '../data/skins';

const W = 60;
const H = 80;
const cache = new Map<string, string>();

export function faceUrl(k: TileKind, skin: TileSkin, hints: boolean): string {
  const key = `${skin.id}|${k}|${hints ? 1 : 0}`;
  let u = cache.get(key);
  if (!u) {
    u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(faceSvg(k, skin, hints));
    cache.set(key, u);
  }
  return u;
}

function text(x: number, y: number, s: string, size: number, fill: string, font: string, weight = 700, extra = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-family="${font.replace(/"/g, "'")}" font-weight="${weight}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;
}

function dot(cx: number, cy: number, r: number, c: string) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.72}" fill="none" stroke="#fff" stroke-width="${r * 0.14}" opacity=".9"/><circle cx="${cx}" cy="${cy}" r="${r * 0.38}" fill="#fff" opacity=".95"/><circle cx="${cx}" cy="${cy}" r="${r * 0.18}" fill="${c}"/></g>`;
}

function stick(cx: number, cy: number, h: number, c: string) {
  const w = 7;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.5" fill="${c}"/><rect x="${x + 1.6}" y="${y + 2}" width="1.6" height="${h - 4}" rx=".8" fill="#fff" opacity=".45"/><rect x="${x - 0.5}" y="${cy - 1}" width="${w + 1}" height="2.2" rx="1" fill="${c}" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/></g>`;
}

function peach(ink: Ink) {
  // the one of bamboo is the Peach of Immortality
  return `<g transform="translate(30 42)">
    <path d="M0 -20 C 16 -20 22 -2 14 10 C 8 19 -8 19 -14 10 C -22 -2 -16 -20 0 -20 Z" fill="${ink.red}"/>
    <path d="M0 -20 C 16 -20 22 -2 14 10 C 10 15 4 17 0 17 C 6 8 6 -8 0 -20 Z" fill="#fff" opacity=".22"/>
    <path d="M0 -20 C 2 -8 1 6 -2 17" stroke="#000" stroke-opacity=".18" stroke-width="1.2" fill="none"/>
    <path d="M0 -20 C -6 -30 -18 -28 -20 -22 C -12 -18 -6 -18 0 -20 Z" fill="${ink.green}"/>
    <path d="M1 -20 C 6 -29 16 -29 19 -24 C 12 -20 6 -19 1 -20 Z" fill="${ink.green}" opacity=".85"/>
  </g>`;
}

const DOT_LAYOUT: Record<number, [number, number, number][]> = {
  2: [[30, 22, 11], [30, 58, 11]],
  3: [[16, 16, 9], [30, 40, 9], [44, 64, 9]],
  4: [[18, 22, 10], [42, 22, 10], [18, 58, 10], [42, 58, 10]],
  5: [[17, 17, 9], [43, 17, 9], [30, 40, 9], [17, 63, 9], [43, 63, 9]],
  6: [[19, 15, 8.5], [41, 15, 8.5], [19, 41, 8.5], [41, 41, 8.5], [19, 65, 8.5], [41, 65, 8.5]],
  7: [[14, 12, 6.5], [30, 20, 6.5], [46, 28, 6.5], [19, 48, 8], [41, 48, 8], [19, 67, 8], [41, 67, 8]],
  8: [[19, 11, 7.8], [41, 11, 7.8], [19, 30.5, 7.8], [41, 30.5, 7.8], [19, 50, 7.8], [41, 50, 7.8], [19, 69.5, 7.8], [41, 69.5, 7.8]],
  9: [[14, 16, 8], [30, 16, 8], [46, 16, 8], [14, 40, 8], [30, 40, 8], [46, 40, 8], [14, 64, 8], [30, 64, 8], [46, 64, 8]],
};

function dotColors(n: number, ink: Ink): string[] {
  const { red: r, green: g, blue: b } = ink;
  switch (n) {
    case 2: return [g, b];
    case 3: return [b, r, g];
    case 4: return [b, g, g, b];
    case 5: return [b, g, r, g, b];
    case 6: return [g, g, r, r, r, r];
    case 7: return [g, g, g, r, r, r, r];
    case 8: return Array(8).fill(b);
    case 9: return [b, b, b, r, r, r, g, g, g];
    default: return [r];
  }
}

function dots(n: number, ink: Ink) {
  if (n === 1) {
    return `<g><circle cx="30" cy="40" r="20" fill="${ink.green}"/><circle cx="30" cy="40" r="16" fill="#fff" opacity=".95"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<circle cx="${30 + Math.cos(a) * 12}" cy="${40 + Math.sin(a) * 12}" r="2.6" fill="${ink.blue}"/>`;
      }).join('')}
      <circle cx="30" cy="40" r="7.5" fill="${ink.red}"/><circle cx="30" cy="40" r="3.5" fill="#fff"/><circle cx="30" cy="40" r="1.8" fill="${ink.red}"/></g>`;
  }
  const cols = dotColors(n, ink);
  return DOT_LAYOUT[n].map(([x, y, r], i) => dot(x, y, r, cols[i])).join('');
}

function bamboo(n: number, ink: Ink) {
  const { red: r, green: g, blue: b } = ink;
  if (n === 1) return peach(ink);
  const out: string[] = [];
  const add = (x: number, y: number, h: number, c: string) => out.push(stick(x, y, h, c));
  switch (n) {
    case 2: add(30, 22, 26, b); add(30, 58, 26, g); break;
    case 3: add(30, 22, 26, b); add(19, 58, 26, g); add(41, 58, 26, g); break;
    case 4: add(19, 22, 26, b); add(41, 22, 26, g); add(19, 58, 26, g); add(41, 58, 26, b); break;
    case 5: add(16, 22, 26, g); add(44, 22, 26, b); add(30, 40, 26, r); add(16, 58, 26, b); add(44, 58, 26, g); break;
    case 6: for (const y of [22, 58]) for (const x of [15, 30, 45]) add(x, y, 26, y === 22 ? g : b); break;
    case 7: add(30, 13, 18, r); for (const y of [37, 64]) for (const x of [15, 30, 45]) add(x, y, 20, g); break;
    case 8: {
      for (const x of [12, 48]) { add(x, 22, 26, g); add(x, 58, 26, g); }
      out.push(`<g transform="rotate(30 24 22)">${stick(24, 22, 24, b)}</g><g transform="rotate(-30 36 22)">${stick(36, 22, 24, b)}</g>`);
      out.push(`<g transform="rotate(-30 24 58)">${stick(24, 58, 24, b)}</g><g transform="rotate(30 36 58)">${stick(36, 58, 24, b)}</g>`);
      break;
    }
    case 9: for (const y of [15, 40, 65]) for (const x of [15, 30, 45]) add(x, y, 21, x === 30 ? r : x === 15 ? g : b); break;
  }
  return out.join('');
}

function flowerMark(cx: number, cy: number, c: string) {
  return Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return `<circle cx="${cx + Math.cos(a) * 4}" cy="${cy + Math.sin(a) * 4}" r="3" fill="${c}" opacity=".85"/>`;
  }).join('') + `<circle cx="${cx}" cy="${cy}" r="2" fill="#f5c542"/>`;
}

export function faceSvg(k: TileKind, skin: TileSkin, hints: boolean): string {
  const ink = skin.ink;
  const font = skin.font ?? SANS;
  let body = '';
  const s = k[0];
  const n = Number(k[1]);
  let hint = '';
  if (s === 'm') {
    body = text(30, 36, NUM_ZH[n], 31, ink.black, font, 800) + text(30, 72, '萬', 31, ink.red, font, 800);
    if (hints) hint = text(8, 12, String(n), 11, ink.blue, 'sans-serif', 800);
  } else if (s === 'p') {
    body = dots(n, ink);
  } else if (s === 's') {
    body = bamboo(n, ink);
    if (hints && n === 1) hint = text(8, 12, '1', 11, ink.green, 'sans-serif', 800);
  } else if (s === 'w') {
    body = text(30, 56, HONOR_ZH[k], 44, ink.black, font, 800);
    if (hints) hint = text(8, 12, { we: 'E', ws: 'S', ww: 'W', wn: 'N' }[k]!, 11, ink.blue, 'sans-serif', 800);
  } else if (k === 'dr') {
    body = text(30, 57, '中', 48, ink.red, font, 900);
  } else if (k === 'dg') {
    body = text(30, 57, '發', 46, ink.green, font, 900);
  } else if (k === 'dw') {
    body = `<rect x="11" y="12" width="38" height="56" rx="5" fill="none" stroke="${ink.blue}" stroke-width="4"/><rect x="17" y="18" width="26" height="44" rx="3" fill="none" stroke="${ink.blue}" stroke-width="1.6"/>`;
  } else if (s === 'f' || s === 'x') {
    const c = s === 'f' ? ink.red : ink.green;
    body = flowerMark(46, 14, c) + text(30, 60, HONOR_ZH[k], 34, c, font, 800) + text(11, 15, String(n), 12, ink.blue, 'sans-serif', 800);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}${hint}</svg>`;
}
