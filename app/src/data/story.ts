// The campaign: Sun Wukong's journey, told one mahjong table at a time.
import type { BotProfile } from '@pm/engine';

export interface Line {
  who: string; // character id
  text: string;
}

export type Goal =
  | { type: 'first' }
  | { type: 'survive'; points: number }
  | { type: 'wins'; n: number }
  | { type: 'tsumo'; n: number }
  | { type: 'points'; points: number };

export interface Opponent {
  id: string; // character id
  profile: BotProfile;
}

export interface Chapter {
  id: string;
  num: number;
  title: string;
  zh: string;
  place: string;
  table: string; // table skin id
  hands: number;
  minFaan: number;
  goal: Goal;
  /** seats: right, across, left of the player */
  opponents: [Opponent, Opponent, Opponent];
  intro: Line[];
  win: Line[];
  lose: Line[];
  reward: number; // peaches
  unlocks?: string[]; // skin names (for display)
}

export function goalText(g: Goal): string {
  switch (g.type) {
    case 'first': return 'Finish the match in 1st place.';
    case 'survive': return `Finish the match with at least ${g.points} points.`;
    case 'wins': return `Win at least ${g.n} hands.`;
    case 'tsumo': return `Win at least ${g.n} hand${g.n > 1 ? 's' : ''} by self-draw (自摸).`;
    case 'points': return `Finish with ${g.points} points or more.`;
  }
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'stone', num: 1, title: 'The Stone Monkey', zh: '石猴出世', place: 'Flower Fruit Mountain', table: 'mountain',
    hands: 2, minFaan: 0, goal: { type: 'first' }, reward: 60,
    opponents: [
      { id: 'gibbon', profile: { personality: 'balanced', skill: 0 } },
      { id: 'ape', profile: { personality: 'greedy', skill: 0 } },
      { id: 'macaque', profile: { personality: 'honors', skill: 0 } },
    ],
    intro: [
      { who: 'narrator', text: 'Atop Flower Fruit Mountain sat a stone egg, nourished by Heaven and Earth since the world began. One day it cracked — and out leapt a monkey.' },
      { who: 'narrator', text: 'The monkeys found a waterfall and swore: whoever passes through and returns unhurt shall be our king.' },
      { who: 'wukong', text: 'Ha! I\'ve already been through the Water Curtain. There\'s a whole cave back there — stone beds, stone pots… and a stone table with 144 tiles on it!' },
      { who: 'gibbon', text: 'Leaping is one thing, little stone. A king must also keep a cool head at the table. Beat us at the tiles and the throne is yours.' },
      { who: 'narrator', text: 'Tip: tap a tile to lift it, tap again to discard. Make four sets and a pair to win. Watch for the glowing buttons when you can claim a tile!' },
    ],
    win: [
      { who: 'ape', text: 'All hail the Handsome Monkey King!' },
      { who: 'wukong', text: 'King of monkeys… yet one day even kings grow old. I will find a master and learn the secret of immortality!' },
    ],
    lose: [{ who: 'gibbon', text: 'Bold heart, wild hands. Breathe, little stone, and try again.' }],
  },
  {
    id: 'dragon', num: 2, title: 'The Dragon King\'s Treasure', zh: '龍宮借寶', place: 'Crystal Palace, Eastern Sea', table: 'sea',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 80, unlocks: ['Golden Cudgel tiles'],
    opponents: [
      { id: 'turtle', profile: { personality: 'defensive', skill: 0 } },
      { id: 'aoguang', profile: { personality: 'flush', skill: 1 } },
      { id: 'shrimp', profile: { personality: 'greedy', skill: 0 } },
    ],
    intro: [
      { who: 'narrator', text: 'Having learned the 72 Transformations and the Somersault Cloud from Patriarch Subodhi, Wukong needed only one thing: a weapon worthy of a king.' },
      { who: 'wukong', text: 'Neighbour Ao Guang! Surely a sea this deep hides something sturdier than these flimsy halberds?' },
      { who: 'aoguang', text: 'There is the iron pillar that anchors the Milky Way. 13,500 jin. No one can lift it… but if you insist on taking it, you must first take it from me at the table.' },
      { who: 'aoguang', text: 'My court plays for a tile\'s colour. Watch the sea — we hoard one suit.' },
      { who: 'narrator', text: 'Tip: from now on a win needs at least 1 faan. Concealed hands, self-draws, dragon pungs, and no flowers all count.' },
    ],
    win: [
      { who: 'narrator', text: 'The pillar glowed and shrank to fit Wukong\'s hand — the As-You-Will Gold-Banded Cudgel.' },
      { who: 'aoguang', text: 'Take it and go! And… please stop shaking the palace.' },
    ],
    lose: [{ who: 'aoguang', text: 'The sea keeps its treasures. Come back when your hands are steadier.' }],
  },
  {
    id: 'heaven', num: 3, title: 'Havoc in Heaven', zh: '大鬧天宮', place: 'Peach Garden of the Queen Mother', table: 'heaven',
    hands: 4, minFaan: 1, goal: { type: 'wins', n: 2 }, reward: 100, unlocks: ['Peach of Immortality tiles', 'Heavenly Court table'],
    opponents: [
      { id: 'nezha', profile: { personality: 'honors', skill: 1 } },
      { id: 'erlang', profile: { personality: 'balanced', skill: 2 } },
      { id: 'giant', profile: { personality: 'greedy', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: 'Heaven tried to tame the monkey with a title — Keeper of the Heavenly Horses. When he learned it was the lowest post in Heaven, he kicked over his desk and went home.' },
      { who: 'wukong', text: 'They made me Great Sage Equal to Heaven to keep me quiet. Then they threw a Peach Banquet and forgot to invite me!' },
      { who: 'nezha', text: 'You ate the peaches. You drank the wine. You swallowed Laozi\'s elixir pills like beans! The Jade Emperor sends us to bring you in.' },
      { who: 'erlang', text: 'My third eye sees through every transformation, monkey. Let us settle this the civilised way.' },
      { who: 'narrator', text: 'Goal: win at least two hands. Heaven\'s generals love their dragons and winds — don\'t feed them honors!' },
    ],
    win: [
      { who: 'giant', text: 'He… he beat Erlang! Somebody fetch the Buddha!' },
      { who: 'wukong', text: 'Emperors take turns, you know. This year, it\'s mine!' },
    ],
    lose: [{ who: 'erlang', text: 'My hound has your scent, Great Sage. Back to the cauldron with you.' }],
  },
  {
    id: 'palm', num: 4, title: 'The Palm of the Buddha', zh: '如來神掌', place: 'Five Elements Mountain', table: 'temple',
    hands: 4, minFaan: 1, goal: { type: 'survive', points: 1600 }, reward: 100,
    opponents: [
      { id: 'ananda', profile: { personality: 'balanced', skill: 1 } },
      { id: 'buddha', profile: { personality: 'defensive', skill: 3 } },
      { id: 'kasyapa', profile: { personality: 'balanced', skill: 1 } },
    ],
    intro: [
      { who: 'buddha', text: 'You wish to rule Heaven? Then a wager: if you can leap out of my right palm in a single somersault, the Jade Throne is yours.' },
      { who: 'wukong', text: 'One somersault is 108,000 li! Your palm isn\'t even a foot across. Deal the tiles, Old Tathagata!' },
      { who: 'narrator', text: 'No one escapes the Buddha\'s palm. But a wise monkey can learn to endure.' },
      { who: 'narrator', text: 'Goal: survive. Finish with at least 1,600 points. The Buddha rarely deals in — play safe, discard what others have already thrown.' },
    ],
    win: [
      { who: 'narrator', text: 'The palm closed and became Five Elements Mountain. Wukong was pinned beneath it — but his spirit was not broken.' },
      { who: 'buddha', text: 'Five hundred years, Great Sage. One day a monk from the East will come to free you. Wait for him.' },
    ],
    lose: [{ who: 'buddha', text: 'Pride is the heaviest mountain of all. Again.' }],
  },
  {
    id: 'gao', num: 5, title: 'The Pig of Gao Village', zh: '高老莊', place: 'Gao Village', table: 'bamboo',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 120,
    opponents: [
      { id: 'gao', profile: { personality: 'balanced', skill: 1 } },
      { id: 'bajie', profile: { personality: 'greedy', skill: 2 } },
      { id: 'elder', profile: { personality: 'defensive', skill: 1 } },
    ],
    intro: [
      { who: 'tang', text: 'Disciple, I lifted the Buddha\'s seal from your mountain. Now you must guard me on the long road to fetch the scriptures.' },
      { who: 'wukong', text: 'Yes, yes, Master. Though I\'d guard you faster if you\'d let me carry you on my cloud…' },
      { who: 'gao', text: 'Holy monk! A pig-faced monster married my daughter and won\'t leave! He eats a whole cart of rice every meal!' },
      { who: 'bajie', text: 'Oink — I\'m a hard-working son-in-law! I plough the fields! I just… also claim every tile I see. Pung! Chow! Pung!' },
      { who: 'narrator', text: 'Zhu Bajie grabs everything. Every claim exposes his hand — watch what he collects.' },
    ],
    win: [
      { who: 'bajie', text: 'Elder brother! I was waiting for the monk all along. Guanyin promised! I\'ll come west — is there food in the West?' },
      { who: 'tang', text: 'You shall be called Bajie — Eight Precepts. The first precept: you may not eat everything.' },
    ],
    lose: [{ who: 'bajie', text: 'Hee hee! Another bowl for me!' }],
  },
  {
    id: 'river', num: 6, title: 'River of Flowing Sand', zh: '流沙河', place: 'The Flowing Sands', table: 'desert',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 120,
    opponents: [
      { id: 'crab', profile: { personality: 'greedy', skill: 1 } },
      { id: 'wujing', profile: { personality: 'defensive', skill: 2 } },
      { id: 'bajie', profile: { personality: 'greedy', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: 'Eight hundred li wide, the River of Flowing Sand: not even a goose feather will float on it.' },
      { who: 'wujing', text: 'I was once Curtain-Lifting General in Heaven. I broke a crystal cup and was banished here, where swords pierce my side every seven days.' },
      { who: 'wujing', text: 'I have waited long for the pilgrims. I will not make it easy. I play patient — I never feed my enemies.' },
      { who: 'bajie', text: 'Why am I playing against my own side?! Fine… but whoever loses carries the luggage.' },
    ],
    win: [
      { who: 'wujing', text: 'I submit. I will carry the luggage — all of it — all the way to the West.' },
      { who: 'bajie', text: 'Best news I\'ve heard all journey.' },
    ],
    lose: [{ who: 'wujing', text: 'The sand keeps those who hurry. Patience, Monkey.' }],
  },
  {
    id: 'bone', num: 7, title: 'Thrice-Beaten White Bone Demon', zh: '三打白骨精', place: 'White Tiger Ridge', table: 'night',
    hands: 4, minFaan: 1, goal: { type: 'tsumo', n: 1 }, reward: 150, unlocks: ['White Bone tiles'],
    opponents: [
      { id: 'bone1', profile: { personality: 'trickster', skill: 1 } },
      { id: 'bone2', profile: { personality: 'trickster', skill: 2 } },
      { id: 'bone3', profile: { personality: 'trickster', skill: 1 } },
    ],
    intro: [
      { who: 'bonedemon', text: 'Eat a single bite of the Tang monk and live forever… but that monkey\'s fiery eyes see through everything.' },
      { who: 'bone1', text: 'Kind monks! I\'ve brought you rice and vegetables. Won\'t you sit and play a round?' },
      { who: 'wukong', text: '(whispering) Master, that maiden, that old woman, that old man — they\'re all the same demon!' },
      { who: 'tang', text: 'Wukong! You will not strike an innocent family. Play fairly or I will recite the Tight-Band Spell!' },
      { who: 'narrator', text: 'Goal: win a hand by self-draw (自摸). Don\'t rely on her discards — she plays tricks.' },
    ],
    win: [
      { who: 'bonedemon', text: 'Three disguises… and three times you saw me! Curse those golden eyes!' },
      { who: 'narrator', text: 'She crumbled into a pile of white bones. On the spine was written: White Bone Lady.' },
    ],
    lose: [{ who: 'bone2', text: 'Such a kind old woman I am. Such a foolish monkey you are.' }],
  },
  {
    id: 'redboy', num: 8, title: 'Red Boy and the Samadhi Fire', zh: '火雲洞', place: 'Fire Cloud Cave', table: 'inferno',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 150, unlocks: ['Fire Cloud Cave table'],
    opponents: [
      { id: 'firelord', profile: { personality: 'greedy', skill: 1 } },
      { id: 'redboy', profile: { personality: 'trickster', skill: 2 } },
      { id: 'smokelord', profile: { personality: 'honors', skill: 1 } },
    ],
    intro: [
      { who: 'redboy', text: 'Uncle Monkey! You were sworn brothers with my father, the Bull Demon King. So you\'re family — and family shares its monks for dinner.' },
      { who: 'wukong', text: 'Your father and I drank wine together five hundred years ago. I\'ll still smack your bottom, nephew.' },
      { who: 'redboy', text: 'Try it! My Samadhi Fire burns even in water. Nobody puts it out!' },
      { who: 'narrator', text: 'Red Boy is a wild card: his discards are unpredictable, and his generals love to claim.' },
    ],
    win: [
      { who: 'narrator', text: 'Guanyin came on her lotus and tamed the boy. He became her attendant, Sudhana, the Child of Good Fortune.' },
      { who: 'redboy', text: 'Fine… but I\'m telling my mother.' },
    ],
    lose: [{ who: 'redboy', text: 'Toasty! Too toasty for you, Uncle?' }],
  },
  {
    id: 'flame', num: 9, title: 'The Flaming Mountain', zh: '火焰山', place: 'The Flaming Mountain', table: 'inferno',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 180, unlocks: ['Flaming Mountain tiles'],
    opponents: [
      { id: 'jadeface', profile: { personality: 'flush', skill: 2 } },
      { id: 'ironfan', profile: { personality: 'balanced', skill: 2 } },
      { id: 'bull', profile: { personality: 'greedy', skill: 2 } },
    ],
    intro: [
      { who: 'narrator', text: 'Eight hundred li of fire blocked the road West. Only one thing could put it out: the Palm-Leaf Fan of Princess Iron Fan.' },
      { who: 'ironfan', text: 'You let Guanyin take my son, Red Boy! You expect me to lend you my fan?' },
      { who: 'bull', text: 'Sworn brother. It\'s been a long time. I hear you\'ve become a monk. I hear you need my wife\'s fan.' },
      { who: 'wukong', text: 'Brother Bull, I\'d rather win it fair than shrink into a bug and fly into her teacup. Again.' },
    ],
    win: [
      { who: 'narrator', text: 'Forty-nine waves of the true fan, and the Flaming Mountain went dark at last. Rain fell for the first time in a thousand years.' },
      { who: 'ironfan', text: 'Take it. Just… tell my son his mother misses him.' },
    ],
    lose: [{ who: 'ironfan', text: 'One wave of my fan and you\'ll be blown 50,000 li away!' }],
  },
  {
    id: 'spider', num: 10, title: 'Cave of Silken Webs', zh: '盤絲洞', place: 'Cave of Silken Webs', table: 'night',
    hands: 4, minFaan: 1, goal: { type: 'points', points: 2400 }, reward: 200, unlocks: ['Silken Web tiles'],
    opponents: [
      { id: 'spider1', profile: { personality: 'flush', skill: 2 } },
      { id: 'spider2', profile: { personality: 'honors', skill: 2 } },
      { id: 'spider3', profile: { personality: 'balanced', skill: 2 } },
    ],
    intro: [
      { who: 'tang', text: 'For once, let me go and beg alms myself. You disciples always do it for me.' },
      { who: 'spider1', text: 'A handsome monk! Sisters, spin the threads — we have a guest for dinner.' },
      { who: 'bajie', text: 'I\'ll rescue him! …after the sisters finish bathing. I mean — I\'ll go right now!' },
      { who: 'narrator', text: 'Goal: finish with 2,400 points or more. You\'ll need big hands — try a one-suit hand or dragon pungs.' },
    ],
    win: [
      { who: 'spider2', text: 'Our webs… cut to ribbons!' },
      { who: 'tang', text: 'Next time… I will let you beg the alms, Wukong.' },
    ],
    lose: [{ who: 'spider3', text: 'Stuck already? Struggle all you like.' }],
  },
  {
    id: 'mirror', num: 11, title: 'The True and False Monkey King', zh: '真假美猴王', place: 'Mount Potalaka', table: 'heaven',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 220,
    opponents: [
      { id: 'guanyin', profile: { personality: 'defensive', skill: 2 } },
      { id: 'sixear', profile: { personality: 'balanced', skill: 3 } },
      { id: 'tang', profile: { personality: 'balanced', skill: 1 } },
    ],
    intro: [
      { who: 'sixear', text: 'I am Sun Wukong. I carry the cudgel. I wear the golden band. I have the fiery eyes.' },
      { who: 'wukong', text: 'Impostor! I am Sun Wukong!' },
      { who: 'guanyin', text: 'Even my eyes cannot tell you apart. Even the Tight-Band Spell pains you both. Let the tiles decide who is true.' },
      { who: 'narrator', text: 'The Six-Eared Macaque plays exactly like you — at your best. Expect no mistakes.' },
    ],
    win: [
      { who: 'buddha', text: 'The Six-Eared Macaque hears all things a thousand li away. But a copy is never the original.' },
      { who: 'tang', text: 'Wukong… forgive me for doubting you.' },
    ],
    lose: [{ who: 'sixear', text: 'Who is the real Great Sage now?' }],
  },
  {
    id: 'west', num: 12, title: 'Vulture Peak', zh: '靈山取經', place: 'Thunderclap Monastery', table: 'temple',
    hands: 8, minFaan: 1, goal: { type: 'first' }, reward: 500, unlocks: ['Buddha\'s Lotus tiles', 'Thunderclap Monastery table'],
    opponents: [
      { id: 'ananda', profile: { personality: 'defensive', skill: 3 } },
      { id: 'buddha', profile: { personality: 'balanced', skill: 3 } },
      { id: 'kasyapa', profile: { personality: 'flush', skill: 3 } },
    ],
    intro: [
      { who: 'narrator', text: 'Fourteen years. Eighty tribulations. At last the pilgrims stood before the golden hall of Thunderclap Monastery.' },
      { who: 'ananda', text: 'Welcome, pilgrims from the East. Before the scriptures are given, there is the small matter of… a gift for the keepers?' },
      { who: 'wukong', text: 'Gifts?! We walked 108,000 li! I\'ll give you a game you won\'t forget.' },
      { who: 'buddha', text: 'One tribulation remains — the eighty-first. Sit, Great Sage. Show me how far you have come.' },
      { who: 'narrator', text: 'The final trial: an eight-hand match against the masters of the West. Finish first.' },
    ],
    win: [
      { who: 'buddha', text: 'Sun Wukong, you shall be the Victorious Fighting Buddha. Your golden band is no longer needed.' },
      { who: 'wukong', text: '(touching his head) It\'s… gone! Master! Brothers! We made it!' },
      { who: 'narrator', text: 'And so the scriptures came East. But they say the monkey still plays a hand now and then — online, against anyone bold enough to sit down.' },
    ],
    lose: [{ who: 'buddha', text: 'The road West is long, Great Sage. Walk it again.' }],
  },
];

export const chapter = (id: string) => CHAPTERS.find((c) => c.id === id);
