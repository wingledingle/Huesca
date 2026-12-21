export interface Character {
  id: string;
  name: string;
  zh: string; // glyph shown on the medallion portrait
  title: string;
  color: string; // medallion colour
  ring: string;
  /** selectable as the player's online avatar */
  playable?: boolean;
  /** painted portrait (art/chars/<img>.webp) */
  img?: string;
}

export const CHARACTERS: Record<string, Character> = {
  narrator: { id: 'narrator', name: 'Storyteller', zh: '書', title: 'Keeper of the Tale', color: '#4a3424', ring: '#c9a25a' },
  wukong: { id: 'wukong', name: 'Sun Wukong', zh: '悟', title: 'Monkey King, Great Sage Equal to Heaven', color: '#c0392b', ring: '#f1c40f', playable: true, img: 'wukong' },
  tang: { id: 'tang', name: 'Tang Sanzang', zh: '唐', title: 'Monk of Tang, pilgrim to the West', color: '#d68910', ring: '#fdebd0', playable: true, img: 'tang' },
  bajie: { id: 'bajie', name: 'Zhu Bajie', zh: '豬', title: 'Pigsy, Marshal of the Heavenly Reeds', color: '#e59866', ring: '#6e2c00', playable: true, img: 'bajie' },
  wujing: { id: 'wujing', name: 'Sha Wujing', zh: '沙', title: 'Sandy, Curtain-Lifting General', color: '#5d6d7e', ring: '#d5dbdb', playable: true, img: 'sha' },
  dragonhorse: { id: 'dragonhorse', name: 'White Dragon Horse', zh: '龍', title: 'Third Prince of the Western Sea', color: '#ecf0f1', ring: '#2e86c1', playable: true, img: 'horse' },
  gibbon: { id: 'gibbon', name: 'Old Gibbon', zh: '猿', title: 'Eldest of Flower Fruit Mountain', color: '#7d6608', ring: '#f9e79f' },
  ape: { id: 'ape', name: 'Bareback Ape', zh: '猩', title: 'Captain of the Monkey Host', color: '#935116', ring: '#edbb99' },
  macaque: { id: 'macaque', name: 'Horse Monkey', zh: '猴', title: 'Marshal of the Water Curtain Cave', color: '#a04000', ring: '#fad7a0' },
  aoguang: { id: 'aoguang', name: 'Ao Guang', zh: '敖', title: 'Dragon King of the Eastern Sea', color: '#1f618d', ring: '#aed6f1', playable: true },
  turtle: { id: 'turtle', name: 'Turtle Chancellor', zh: '龜', title: 'Minister of the Crystal Palace', color: '#196f3d', ring: '#a9dfbf' },
  shrimp: { id: 'shrimp', name: 'Shrimp General', zh: '蝦', title: 'Captain of the Sea Guard', color: '#e74c3c', ring: '#fadbd8' },
  erlang: { id: 'erlang', name: 'Erlang Shen', zh: '楊', title: 'Illustrious Sage, God with the Third Eye', color: '#2c3e50', ring: '#f4d03f', playable: true },
  nezha: { id: 'nezha', name: 'Nezha', zh: '哪', title: 'Third Lotus Prince', color: '#e91e63', ring: '#f8bbd0', playable: true },
  giant: { id: 'giant', name: 'Giant Spirit God', zh: '巨', title: 'Vanguard of the Heavenly Host', color: '#6c3483', ring: '#d2b4de' },
  buddha: { id: 'buddha', name: 'Tathagata Buddha', zh: '佛', title: 'The Enlightened One of the West', color: '#b7950b', ring: '#fff3c4', img: 'buddha' },
  ananda: { id: 'ananda', name: 'Ananda', zh: '阿', title: 'Venerable Disciple', color: '#ca6f1e', ring: '#fdebd0' },
  kasyapa: { id: 'kasyapa', name: 'Kasyapa', zh: '迦', title: 'Venerable Disciple', color: '#a04000', ring: '#f6ddcc' },
  jade: { id: 'jade', name: 'Jade Emperor', zh: '玉', title: 'Great Heavenly Sovereign', color: '#b7950b', ring: '#fff3c4', img: 'jade' },
  gao: { id: 'gao', name: 'Squire Gao', zh: '高', title: 'Master of Gao Village', color: '#7b7d7d', ring: '#e5e7e9' },
  elder: { id: 'elder', name: 'Village Elder', zh: '老', title: 'Keeper of Gao Village\'s Shrine', color: '#566573', ring: '#d6dbdf' },
  crab: { id: 'crab', name: 'River Crab', zh: '蟹', title: 'Lurker of the Flowing Sands', color: '#ba4a00', ring: '#f5cba7' },
  bone1: { id: 'bone1', name: 'Village Maiden', zh: '女', title: '…or is she?', color: '#f5b7b1', ring: '#922b21' },
  bone2: { id: 'bone2', name: 'Old Woman', zh: '婆', title: '…searching for her daughter', color: '#d5d8dc', ring: '#922b21' },
  bone3: { id: 'bone3', name: 'Old Man', zh: '翁', title: '…searching for his family', color: '#aab7b8', ring: '#922b21' },
  bonedemon: { id: 'bonedemon', name: 'White Bone Demon', zh: '骨', title: 'Lady White Bone', color: '#f2f3f4', ring: '#641e16', img: 'bone' },
  redboy: { id: 'redboy', name: 'Red Boy', zh: '紅', title: 'Holy Child King, Master of Samadhi Fire', color: '#cb4335', ring: '#f9e79f', playable: true, img: 'redboy' },
  firelord: { id: 'firelord', name: 'Fire Lord', zh: '火', title: 'General of the Fire Cloud Cave', color: '#e67e22', ring: '#7e5109' },
  smokelord: { id: 'smokelord', name: 'Smoke Lord', zh: '煙', title: 'General of the Fire Cloud Cave', color: '#5f6a6a', ring: '#f0b27a' },
  ironfan: { id: 'ironfan', name: 'Princess Iron Fan', zh: '扇', title: 'Rakshasi of the Palm-Leaf Cave', color: '#117864', ring: '#f7dc6f', playable: true, img: 'ironfan' },
  bull: { id: 'bull', name: 'Bull Demon King', zh: '牛', title: 'Great Sage Who Pacifies Heaven', color: '#424949', ring: '#e74c3c', playable: true },
  jadeface: { id: 'jadeface', name: 'Jade-Faced Princess', zh: '玉', title: 'Lady of the Cloud-Touching Cave', color: '#48c9b0', ring: '#fdfefe' },
  spider1: { id: 'spider1', name: 'Eldest Spider', zh: '蛛', title: 'First of the Seven Sisters', color: '#6c3483', ring: '#f5b7b1', img: 'spider' },
  spider2: { id: 'spider2', name: 'Second Spider', zh: '絲', title: 'Second of the Seven Sisters', color: '#884ea0', ring: '#fadbd8' },
  spider3: { id: 'spider3', name: 'Third Spider', zh: '網', title: 'Third of the Seven Sisters', color: '#a569bd', ring: '#f9ebea' },
  sixear: { id: 'sixear', name: 'Six-Eared Macaque', zh: '六', title: 'The Monkey Who Hears All Things', color: '#7b241c', ring: '#abb2b9' },
  guanyin: { id: 'guanyin', name: 'Guanyin', zh: '觀', title: 'Bodhisattva of Mercy', color: '#f8f9f9', ring: '#5dade2', playable: true, img: 'guanyin' },
};

export const character = (id: string): Character => CHARACTERS[id] ?? CHARACTERS.wukong;
export const PLAYABLE = Object.values(CHARACTERS).filter((c) => c.playable);
