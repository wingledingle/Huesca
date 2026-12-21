// Cosmetic skins. Tile skins change the tile body + ink; table skins change the felt.

export interface Ink {
  black: string;
  red: string;
  green: string;
  blue: string;
}

export interface TileSkin {
  id: string;
  name: string;
  zh: string;
  desc: string;
  /** cost in peaches; 0 = free */
  price: number;
  /** unlocked by finishing this story chapter instead of buying */
  chapter?: string;
  face: string; // CSS background for tile face
  edge: string; // colour of the tile's thickness (bottom edge)
  back: string; // CSS background for tile backs
  backEdge: string;
  border: string;
  ink: Ink;
  glow?: string; // optional glow around tiles
  font?: string; // font family for glyphs
  /** painted face artwork: the glyph is inset further so it sits inside the frame */
  art?: boolean;
}

export interface TableSkin {
  id: string;
  name: string;
  zh: string;
  desc: string;
  price: number;
  chapter?: string;
  felt: string; // CSS background
  rim: string;
  accent: string;
  text: string;
}

import { asset } from '../asset';

const SERIF = "'Noto Serif CJK SC','Noto Serif CJK TC','Source Han Serif SC','Songti SC','STSong',serif";
const SANS = "'Noto Sans CJK SC','Noto Sans CJK TC','Source Han Sans SC','PingFang SC','WenQuanYi Zen Hei',sans-serif";


const STD_INK: Ink = { black: '#1d2433', red: '#c0262d', green: '#1c7a43', blue: '#1f4fa0' };
function artSkin(id: string, name: string, zh: string, desc: string, price: number, back: string, backEdge: string, ink: Partial<Ink> = {}, extra: Partial<TileSkin> = {}): TileSkin {
  return {
    id: 'a-' + id, name, zh, desc, price, art: true,
    face: `url(${asset(`art/tiles/${id}.webp`)}) center/100% 100% no-repeat`, edge: 'rgba(0,0,0,.25)', border: 'transparent',
    back, backEdge, ink: { ...STD_INK, ...ink }, ...extra,
  };
}

/** Painted sets. The first twelve are free from the start (with Temple Ivory, thirteen in all). */
const ART_SKINS: TileSkin[] = [
  artSkin('lacquer', 'Palace Lattice', '宮格', 'Red key-fret borders from the Tang palace halls.', 0, 'linear-gradient(160deg,#c8312a,#7d120d)', '#560b07'),
  artSkin('porcelain', 'Blue Porcelain', '青花', 'Cobalt blossoms glazed on white clay.', 0, 'linear-gradient(160deg,#3f6fc2,#1c3f7d)', '#12295a', { black: '#1b2a55', blue: '#1f4fa0' }),
  artSkin('jade', 'Green Jade', '碧玉', 'Polished from a single river stone.', 0, 'linear-gradient(160deg,#3fa86f,#1b6a40)', '#114a2b', { black: '#0e3b2a' }),
  artSkin('cloud', 'Auspicious Clouds', '祥雲', 'Golden clouds drifting at the corners.', 0, 'linear-gradient(160deg,#e0b864,#a87a2a)', '#7a5515'),
  artSkin('rosewood', 'Rosewood', '紫檀', 'Dark wood inlaid with brass fretwork.', 0, 'linear-gradient(160deg,#6e3b1f,#3b1c0c)', '#2a1206'),
  artSkin('marble', 'Temple Marble', '大理石', 'Veined stone from a mountain shrine.', 0, 'linear-gradient(160deg,#cfc6b8,#8f8577)', '#615849'),
  artSkin('blossom', 'Plum Blossom', '梅花', 'Pink plum branches in early spring.', 0, 'linear-gradient(160deg,#f2a1b6,#c55a78)', '#8c3450', { black: '#4a1f2e' }),
  artSkin('sky', 'Azure Sky', '青天', 'Blue clouds above the Southern Gate.', 0, 'linear-gradient(160deg,#7fb2e8,#3e6fb0)', '#284c80'),
  artSkin('lotus', 'Golden Lotus', '金蓮台', 'A lotus throne framed in gold.', 0, 'linear-gradient(160deg,#f0c757,#b8860b)', '#7a5000', { black: '#3b2400' }),
  artSkin('bamboo', 'Bamboo Grove', '竹林', 'Green stalks and leaves at every edge.', 0, 'linear-gradient(160deg,#7ea64a,#3d6623)', '#28451a'),
  artSkin('wave', 'Eastern Sea', '東海', 'Waves rolling in from the Dragon King\'s sea.', 0, 'linear-gradient(160deg,#3b78c4,#173f7a)', '#0e2a55'),
  artSkin('scale', 'Dragon Scale', '龍鱗', 'Teal scales edged in gold.', 0, 'linear-gradient(160deg,#2f9c8e,#145a52)', '#0c3d37', { black: '#0d3a33' }),
  artSkin('spider', 'Spider Silk', '蛛網', 'Webs spun in the corners of a purple frame.', 0, 'linear-gradient(160deg,#8a5bb0,#4c2068)', '#2f1243', { black: '#2c1640' }, { chapter: 'spider' }),
  artSkin('flame', 'Samadhi Fire', '三昧火', 'Flames licking up from the bottom of the tile.', 0, 'linear-gradient(0deg,#ff9a1a,#e2361b 45%,#6e0f0a)', '#4a0905', {}, { chapter: 'redboy', glow: 'rgba(255,100,30,.35)' }),
  artSkin('dragon', 'Twin Dragons', '雙龍', 'Two golden dragons guard the foot of every tile.', 0, 'linear-gradient(160deg,#f0c757,#a66d00)', '#7a5000', { black: '#3b2400' }, { chapter: 'dragon', glow: 'rgba(255,215,90,.4)' }),
  artSkin('night', 'Crescent Night', '新月', 'Stars and a crescent moon over evening clouds.', 450, 'radial-gradient(circle at 70% 25%,#f5e7a1 0 8%,#2b3558 9%,#121628 80%)', '#0a0d18', {}, { glow: 'rgba(160,180,255,.3)' }),
];

const CLASSIC_SKINS: TileSkin[] = [
  {
    id: 'ivory', name: 'Temple Ivory', zh: '象牙', desc: 'The classic bone-and-bamboo set of the Tang court.', price: 0,
    face: 'linear-gradient(160deg,#fffdf4 0%,#f3ead2 100%)', edge: '#2f7a4f', back: 'linear-gradient(160deg,#3c9a63,#1f6b41)', backEdge: '#164d2e',
    border: '#d9ceb0', ink: { black: '#1d2433', red: '#c0262d', green: '#1c7a43', blue: '#1f4fa0' },
  },
  {
    id: 'jade', name: 'Imperial Jade', zh: '翡翠', desc: 'Carved from the Jade Emperor\'s own quarry.', price: 120,
    face: 'linear-gradient(160deg,#e9fff3 0%,#bfe8d0 100%)', edge: '#0d5c3a', back: 'radial-gradient(circle at 30% 30%,#36c48a,#0b6b44 70%)', backEdge: '#074a2f',
    border: '#8fd3ae', ink: { black: '#0e3b2a', red: '#b3122a', green: '#0b7a4a', blue: '#0f5f7a' },
  },
  {
    id: 'peach', name: 'Peach of Immortality', zh: '蟠桃', desc: 'Grown in the Queen Mother\'s garden. One bite: 3,000 years.', price: 0, chapter: 'heaven',
    face: 'linear-gradient(160deg,#fff6f4 0%,#ffd9d3 100%)', edge: '#d24f6b', back: 'radial-gradient(circle at 35% 30%,#ffb3b8,#e05775 65%,#a8304b)', backEdge: '#8a2340',
    border: '#f2b7bf', ink: { black: '#5a1f33', red: '#d61f47', green: '#3c8a3e', blue: '#8a3ca0' },
  },
  {
    id: 'cloud', name: 'Somersault Cloud', zh: '筋斗雲', desc: 'Light as vapour; travels 108,000 li in a single leap.', price: 200,
    face: 'linear-gradient(160deg,#ffffff 0%,#e3effc 100%)', edge: '#6f9bd1', back: 'linear-gradient(160deg,#a9cdf5,#5b8fd0)', backEdge: '#3f6aa8',
    border: '#c6d9f0', ink: { black: '#1e3355', red: '#d43a3a', green: '#2b8a6e', blue: '#2e5fb8' },
  },
  {
    id: 'cudgel', name: 'Golden Cudgel', zh: '金箍棒', desc: 'Weighs 13,500 jin. Banded in gold, forged as the sea\'s anchor.', price: 0, chapter: 'dragon',
    face: 'linear-gradient(160deg,#fff5d6 0%,#f0cf7c 100%)', edge: '#8a1c12', back: 'linear-gradient(160deg,#d8312a 0%,#9b130e 60%,#d9a53a 60%,#d9a53a 68%,#9b130e 68%)', backEdge: '#6e0d09',
    border: '#d9ae54', ink: { black: '#3a1a05', red: '#b5170f', green: '#4f6b10', blue: '#7a3d0b' }, glow: 'rgba(255,200,60,.35)',
  },
  {
    id: 'bone', name: 'White Bone Demon', zh: '白骨', desc: 'Thrice disguised, thrice struck down. Pale and cold to the touch.', price: 0, chapter: 'bone',
    face: 'linear-gradient(160deg,#f4f1ea 0%,#d6d0c4 100%)', edge: '#2a2526', back: 'repeating-linear-gradient(45deg,#3a3335 0 6px,#2a2426 6px 12px)', backEdge: '#151112',
    border: '#bfb7a8', ink: { black: '#2a2526', red: '#8c0d1c', green: '#4b5d4a', blue: '#3e4a66' },
  },
  {
    id: 'ink', name: 'Scholar\'s Ink', zh: '水墨', desc: 'Painted in a single breath on rice paper by a monk of Chang\'an.', price: 250,
    face: 'linear-gradient(160deg,#f7f4ec 0%,#e6e0d0 100%)', edge: '#3d3a36', back: 'radial-gradient(circle at 70% 70%,#6b6660,#2b2926 75%)', backEdge: '#1b1a18',
    border: '#cfc7b4', ink: { black: '#1a1a1a', red: '#a3241e', green: '#3a3a3a', blue: '#555555' }, font: SERIF,
  },
  {
    id: 'flame', name: 'Flaming Mountain', zh: '火焰山', desc: 'Forged on the 800-li ridge only Iron Fan can cool.', price: 0, chapter: 'flame',
    face: 'linear-gradient(160deg,#2b1410 0%,#160a08 100%)', edge: '#ff6a1a', back: 'linear-gradient(0deg,#ff9a1a,#e2361b 45%,#6e0f0a)', backEdge: '#4a0905',
    border: '#7a2a14', ink: { black: '#ffd9a0', red: '#ff5a36', green: '#ffb02e', blue: '#ff8a3d' }, glow: 'rgba(255,100,30,.45)',
  },
  {
    id: 'pearl', name: 'Dragon King\'s Pearl', zh: '龍珠', desc: 'Dredged from the Crystal Palace beneath the Eastern Sea.', price: 300,
    face: 'linear-gradient(160deg,#f4fbff 0%,#cfe6f5 100%)', edge: '#0d4b74', back: 'radial-gradient(circle at 40% 35%,#7fd8ff,#1677b3 55%,#0a3b63)', backEdge: '#062a47',
    border: '#9cc7e2', ink: { black: '#0a2b48', red: '#c41e5a', green: '#0b8a7a', blue: '#1a5fc4' }, glow: 'rgba(80,190,255,.35)',
  },
  {
    id: 'spider', name: 'Silken Web', zh: '盤絲', desc: 'Spun by seven sisters in the Cave of Silken Webs.', price: 0, chapter: 'spider',
    face: 'linear-gradient(160deg,#fbf7ff 0%,#e6dbf2 100%)', edge: '#5a2b7a', back: 'repeating-radial-gradient(circle at 50% 50%,#7c45a3 0 3px,#4c2068 3px 7px)', backEdge: '#2f1243',
    border: '#cdb9e0', ink: { black: '#2c1640', red: '#c2185b', green: '#5a7d2b', blue: '#5e35b1' },
  },
  {
    id: 'lotus', name: 'Buddha\'s Lotus', zh: '金蓮', desc: 'Gilded petals from the Thunderclap Monastery. Granted to those who reach the West.', price: 0, chapter: 'west',
    face: 'linear-gradient(160deg,#fffaf0 0%,#f6e3b5 100%)', edge: '#b8860b', back: 'radial-gradient(circle at 50% 40%,#fff1b8,#e8b830 45%,#a66d00)', backEdge: '#7a5000',
    border: '#e2c36b', ink: { black: '#3b2400', red: '#c0392b', green: '#9c7a00', blue: '#8e44ad' }, glow: 'rgba(255,215,90,.55)', font: SERIF,
  },
  {
    id: 'midnight', name: 'Moonlit Pilgrim', zh: '月夜', desc: 'For journeys made by lantern light.', price: 400,
    face: 'linear-gradient(160deg,#28304a 0%,#151a2b 100%)', edge: '#c9b46a', back: 'radial-gradient(circle at 70% 25%,#f5e7a1 0 8%,#2b3558 9%,#121628 80%)', backEdge: '#0a0d18',
    border: '#3c4668', ink: { black: '#e8e3cf', red: '#ff6b6b', green: '#6fe0a8', blue: '#7fb2ff' }, glow: 'rgba(160,180,255,.3)',
  },
];

export const TILE_SKINS: TileSkin[] = [CLASSIC_SKINS[0], ...ART_SKINS, ...CLASSIC_SKINS.slice(1)];


const tex = (id: string, shade = 0.35) =>
  `radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 35%,rgba(0,0,0,${shade + 0.25}) 100%),linear-gradient(rgba(0,0,0,${shade}),rgba(0,0,0,${shade})),url(${asset(`art/tables/${id}.webp`)}) center/cover`;

const TEXTURE_TABLES: TableSkin[] = [
  { id: 'x-felt', name: 'Teahouse Felt', zh: '茶館', desc: 'Green baize from a Chang\'an teahouse.', price: 0, felt: tex('felt', 0.1), rim: '#4a2e12', accent: '#f2c14e', text: '#f6f1e0' },
  { id: 'x-wood', name: 'Old Inn Table', zh: '客棧', desc: 'A scarred plank table where pilgrims rest.', price: 0, felt: tex('wood', 0.2), rim: '#2b1709', accent: '#ffd37a', text: '#fff5e3' },
  { id: 'x-lacquer', name: 'Red Lacquer', zh: '朱漆', desc: 'Glossy cinnabar lacquer from the palace.', price: 0, felt: tex('lacquer', 0.3), rim: '#c9a94a', accent: '#ffe08a', text: '#fff4dc' },
  { id: 'x-jade', name: 'Jade Slab', zh: '玉台', desc: 'One slab of pale jade, cool to the touch.', price: 0, felt: tex('jade', 0.4), rim: '#1d5a36', accent: '#fff3b0', text: '#f3fff6' },
  { id: 'x-stone', name: 'Temple Stone', zh: '石台', desc: 'Weathered slate from a mountain shrine.', price: 0, felt: tex('stone', 0.2), rim: '#3a3a40', accent: '#ffd76a', text: '#f3f3f6' },
  { id: 'x-silk', name: 'Mountain Silk', zh: '山水錦', desc: 'Embroidered peaks and golden clouds.', price: 180, felt: tex('silk', 0.45), rim: '#6b4a1a', accent: '#ffe39a', text: '#fff8e7' },
  { id: 'x-waves', name: 'Dragon Sea', zh: '海浪', desc: 'The waves above the Crystal Palace.', price: 0, chapter: 'dragon', felt: tex('waves', 0.45), rim: '#123a6a', accent: '#bff3ff', text: '#eefcff' },
  { id: 'x-sand', name: 'Desert Dunes', zh: '沙漠', desc: 'The endless sand of the road West.', price: 180, felt: tex('sand', 0.45), rim: '#5f3c15', accent: '#fff0c2', text: '#fff5e3' },
  { id: 'x-clouds', name: 'Cloud Palace', zh: '雲宮', desc: 'Golden-edged clouds of the Heavenly Court.', price: 0, chapter: 'heaven', felt: tex('clouds', 0.45), rim: '#c9a94a', accent: '#ffe08a', text: '#f3f6ff' },
];

const CLASSIC_TABLES: TableSkin[] = [
  {
    id: 'mountain', name: 'Flower Fruit Mountain', zh: '花果山', desc: 'Where a monkey was born from stone.', price: 0,
    felt: 'radial-gradient(ellipse at 50% 45%,#2f7d4d 0%,#1d5a36 55%,#0f3720 100%)', rim: '#5a3a1e', accent: '#f2c14e', text: '#f6f1e0',
  },
  {
    id: 'heaven', name: 'Heavenly Court', zh: '天庭', desc: 'Clouds of jade and gold above the Southern Gate.', price: 0, chapter: 'heaven',
    felt: 'radial-gradient(ellipse at 50% 40%,#5b7fc7 0%,#2f4c8f 55%,#172750 100%)', rim: '#c9a94a', accent: '#ffe08a', text: '#f3f6ff',
  },
  {
    id: 'sea', name: 'Crystal Palace', zh: '水晶宮', desc: 'The Dragon King\'s hall beneath the Eastern Sea.', price: 150,
    felt: 'radial-gradient(ellipse at 50% 35%,#1aa0a6 0%,#0d6772 55%,#063542 100%)', rim: '#2b5d74', accent: '#8ff0ff', text: '#eafcff',
  },
  {
    id: 'desert', name: 'Silk Road Sands', zh: '絲路', desc: 'Ten thousand li of dunes on the road West.', price: 150,
    felt: 'radial-gradient(ellipse at 50% 45%,#c8964f 0%,#9c6a2e 55%,#5f3c15 100%)', rim: '#4a2e12', accent: '#ffe0a3', text: '#fff5e3',
  },
  {
    id: 'inferno', name: 'Fire Cloud Cave', zh: '火雲洞', desc: 'Home of Red Boy and his Samadhi fire.', price: 0, chapter: 'redboy',
    felt: 'radial-gradient(ellipse at 50% 55%,#8a2414 0%,#561008 55%,#250402 100%)', rim: '#2b0d06', accent: '#ffb347', text: '#ffeede',
  },
  {
    id: 'bamboo', name: 'Bamboo Grove', zh: '竹林', desc: 'A quiet clearing where pilgrims rest.', price: 220,
    felt: 'repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 38px),radial-gradient(ellipse at 50% 45%,#5e8f3a 0%,#3d6623 55%,#1f3a10 100%)', rim: '#3b2a14', accent: '#e8f5a0', text: '#f5f9e8',
  },
  {
    id: 'temple', name: 'Thunderclap Monastery', zh: '雷音寺', desc: 'The golden hall at Vulture Peak.', price: 0, chapter: 'west',
    felt: 'radial-gradient(ellipse at 50% 40%,#b0322a 0%,#7a1a14 55%,#3d0805 100%)', rim: '#d4a536', accent: '#ffd76a', text: '#fff4dc',
  },
  {
    id: 'night', name: 'Lantern Night', zh: '燈夜', desc: 'Paper lanterns over a sleeping inn.', price: 350,
    felt: 'radial-gradient(circle at 15% 20%,rgba(255,180,80,.25) 0 6%,transparent 7%),radial-gradient(circle at 85% 25%,rgba(255,120,80,.22) 0 5%,transparent 6%),radial-gradient(ellipse at 50% 50%,#26315a 0%,#141a35 60%,#070915 100%)', rim: '#1a1208', accent: '#ffcf7a', text: '#ecefff',
  },
];

export const TABLE_SKINS: TableSkin[] = [CLASSIC_TABLES[0], ...TEXTURE_TABLES, ...CLASSIC_TABLES.slice(1)];

export const tileSkin = (id: string) => TILE_SKINS.find((s) => s.id === id) ?? TILE_SKINS[0];
export const tableSkin = (id: string) => TABLE_SKINS.find((s) => s.id === id) ?? TABLE_SKINS[0];
export { SERIF, SANS };
