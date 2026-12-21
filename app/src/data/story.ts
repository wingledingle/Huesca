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
    id: 'stone', num: 1, title: 'The Stone Monkey', zh: '石猴出世', place: 'Flower Fruit Mountain', table: 'x-stone',
    hands: 2, minFaan: 0, goal: { type: 'first' }, reward: 60,
    opponents: [
      { id: 'gibbon', profile: { personality: 'balanced', skill: 0 } },
      { id: 'ape', profile: { personality: 'greedy', skill: 0 } },
      { id: 'macaque', profile: { personality: 'honors', skill: 0 } },
    ],
    intro: [
      { who: 'narrator', text: "Before the world had a name, a stone sat on the peak of Flower Fruit Mountain, drinking sunlight and moonlight." },
      { who: 'narrator', text: "One morning it split with a crack like thunder, and a monkey stepped out. Twin beams shot from his eyes and reached the Jade Emperor's throne." },
      { who: 'jade', text: "…It is only a monkey, born of stone. Let him be." },
      { who: 'narrator', text: "Below, the monkey tribe stood at the roaring Water Curtain. Whoever went through and came back alive would be their king. No one moved. Then the stone monkey jumped." },
      { who: 'wukong', text: "Ha! Nothing behind it but a dry cave, a stone bridge… and a stone table with a hundred and forty-four tiles laid out like they've been waiting for me!" },
      { who: 'gibbon', text: "Jumping through water takes nerve. Ruling takes a cool head. Beat us three at those tiles, little stone, and we'll bow." },
      { who: 'wukong', text: "Sit down, old one. I've got nerve to spare." },
    ],
    win: [
      { who: 'ape', text: "Hail the Handsome Monkey King! A thousand years to the king!" },
      { who: 'narrator', text: "He feasted for three hundred years. Then, at one banquet, he wept." },
      { who: 'wukong', text: "One day the King of Hell will send for me, crown or no crown. I won't wait for him. I'll find someone who knows how to live forever." },
    ],
    lose: [
      { who: 'gibbon', text: "You leap before you look. Water forgives that. Tiles don't." },
    ],
  },
  {
    id: 'dragon', num: 2, title: 'The Dragon King\'s Treasure', zh: '龍宮借寶', place: 'Crystal Palace, Eastern Sea', table: 'x-waves',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 80, unlocks: ['Golden Cudgel tiles'],
    opponents: [
      { id: 'turtle', profile: { personality: 'defensive', skill: 0 } },
      { id: 'aoguang', profile: { personality: 'flush', skill: 1 } },
      { id: 'shrimp', profile: { personality: 'greedy', skill: 0 } },
    ],
    intro: [
      { who: 'narrator', text: "Patriarch Subodhi taught him seventy-two transformations and a cloud-somersault of 108,000 li, named him Sun Wukong, 'Awakened to Emptiness', and threw him out for showing off." },
      { who: 'wukong', text: "Every king needs a weapon. Every weapon in my cave bends like a noodle. And under the Eastern Sea, I hear, the Dragon King has a whole armoury…" },
      { who: 'aoguang', text: "You've already broken a 3,600-jin halberd and a 7,200-jin fork. What is left? Only the iron pillar my ancestors used to measure the depth of the sea." },
      { who: 'wukong', text: "Show me." },
      { who: 'aoguang', text: "It weighs 13,500 jin. No one has moved it since the Great Yu tamed the floods. If you want it, win it from my court. We play deep, monkey, like the sea." },
    ],
    win: [
      { who: 'narrator', text: "Wukong laid a hand on the pillar. 'Smaller,' he said, and it shrank. 'Smaller.' It became a needle he tucked behind his ear. Its bands read: As-You-Will Gold-Banded Cudgel." },
      { who: 'aoguang', text: "…Take it. Just please stop rattling the palace on the way out." },
      { who: 'wukong', text: "And a suit of armour. And boots. Your brothers have some? Splendid." },
    ],
    lose: [
      { who: 'aoguang', text: "The sea keeps what it holds. Come back when your hands are steadier." },
    ],
  },
  {
    id: 'heaven', num: 3, title: 'Havoc in Heaven', zh: '大鬧天宮', place: 'Peach Garden of the Queen Mother', table: 'x-clouds',
    hands: 4, minFaan: 1, goal: { type: 'wins', n: 2 }, reward: 100, unlocks: ['Peach of Immortality tiles', 'Heavenly Court table'],
    opponents: [
      { id: 'nezha', profile: { personality: 'honors', skill: 1 } },
      { id: 'erlang', profile: { personality: 'balanced', skill: 2 } },
      { id: 'giant', profile: { personality: 'greedy', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "Heaven tried to tame him with a title, Keeper of the Heavenly Horses. When he learned it was the lowest post in Heaven, he kicked over his desk and flew home." },
      { who: 'jade', text: "Then call him 'Great Sage Equal to Heaven.' A title costs us nothing. Give him the Peach Garden to guard. What harm can he do?" },
      { who: 'narrator', text: "He ate the ripest peaches. He drank the banquet's wine. He wandered into Laozi's alchemy hall and ate the elixir of immortality like roasted beans." },
      { who: 'nezha', text: "A hundred thousand soldiers are camped around your mountain, monkey. Come quietly." },
      { who: 'wukong', text: "Quietly? I'm full of peaches, wine and five gourds of Laozi's pills. I'm not doing anything quietly today." },
      { who: 'erlang', text: "My third eye sees through all seventy-two of your shapes. Sit. We'll settle this at the table." },
    ],
    win: [
      { who: 'giant', text: "He… he beat Erlang. Somebody tell the Jade Emperor. No — not me." },
      { who: 'wukong', text: "Emperors take turns, they say. Tell the old man to pack his things. This year the throne is mine!" },
      { who: 'narrator', text: "They put him in Laozi's furnace for forty-nine days. He came out with eyes of fire and gold, and he was angrier than before." },
    ],
    lose: [
      { who: 'erlang', text: "My hound has your scent now, Great Sage. Back to the furnace." },
    ],
  },
  {
    id: 'palm', num: 4, title: 'The Palm of the Buddha', zh: '如來神掌', place: 'Five Elements Mountain', table: 'x-stone',
    hands: 4, minFaan: 1, goal: { type: 'survive', points: 1600 }, reward: 100,
    opponents: [
      { id: 'ananda', profile: { personality: 'balanced', skill: 1 } },
      { id: 'buddha', profile: { personality: 'defensive', skill: 3 } },
      { id: 'kasyapa', profile: { personality: 'balanced', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "Heaven had no one left who could stop him. They sent West, to the Buddha." },
      { who: 'buddha', text: "You want the Jade Throne? Then let us bet. Leap out of my right palm in one somersault, and it is yours. Fail, and you go down to earth." },
      { who: 'wukong', text: "One somersault is 108,000 li. Your palm isn't a foot across. Deal, Tathagata!" },
      { who: 'narrator', text: "He leapt, and flew until he saw five pink pillars at the end of the sky." },
      { who: 'narrator', text: "He wrote 'The Great Sage Equal to Heaven was here' on the middle one, and relieved himself at the foot of the first, for good measure." },
      { who: 'buddha', text: "Look at my middle finger, Great Sage. Smell your hand." },
      { who: 'narrator', text: "You cannot beat the Buddha. Survive him." },
    ],
    win: [
      { who: 'narrator', text: "The palm turned over and became a mountain of five elements: metal, wood, water, fire and earth. The monkey was pinned beneath it with only his head free." },
      { who: 'buddha', text: "Hungry, you will eat iron pellets. Thirsty, you will drink molten copper. In five hundred years a monk from the East will come by. Be ready for him." },
    ],
    lose: [
      { who: 'buddha', text: "Pride is the heaviest mountain there is. Again." },
    ],
  },
  {
    id: 'gao', num: 5, title: 'The Pig of Gao Village', zh: '高老莊', place: 'Gao Village', table: 'x-wood',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 120,
    opponents: [
      { id: 'gao', profile: { personality: 'balanced', skill: 1 } },
      { id: 'bajie', profile: { personality: 'greedy', skill: 2 } },
      { id: 'elder', profile: { personality: 'defensive', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "Five hundred years later, a young monk on a white horse climbed the mountain and peeled away a golden seal. The rock cracked and fell." },
      { who: 'wukong', text: "Master! I've waited five centuries. I'll carry your bags, chase off tigers, anything. Just never put me back under that mountain." },
      { who: 'tang', text: "Then put on this cap, a gift from the Bodhisattva. You'll need it on the road." },
      { who: 'narrator', text: "There was a golden band inside it. Wukong didn't learn about the spell that tightened it until later." },
      { who: 'gao', text: "Holy monk! A pig-faced monster married my daughter. He ploughs the fields in a day, but he eats a cartload of rice at every meal, and now he's locked her in the back house!" },
      { who: 'bajie', text: "I'm a good son-in-law! I work hard! And yes, I take every tile I see. Pung! Chow! Pung again! Leaving them lying around is wasteful!" },
    ],
    win: [
      { who: 'bajie', text: "Wait, you're the pilgrims? Guanyin told me to wait for you! I was a Heavenly Marshal once, demoted for being friendly with the Moon Goddess. Is there food in the West?" },
      { who: 'tang', text: "Your name will be Bajie: Eight Precepts. The first is that you do not eat everything." },
      { who: 'bajie', text: "…Which is the second one?" },
    ],
    lose: [
      { who: 'bajie', text: "Hee hee! Another bowl for me!" },
    ],
  },
  {
    id: 'river', num: 6, title: 'River of Flowing Sand', zh: '流沙河', place: 'The Flowing Sands', table: 'x-sand',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 120,
    opponents: [
      { id: 'crab', profile: { personality: 'greedy', skill: 1 } },
      { id: 'wujing', profile: { personality: 'defensive', skill: 2 } },
      { id: 'bajie', profile: { personality: 'greedy', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "The River of Flowing Sand is 800 li wide. A goose feather sinks in it. A reed-flower goes straight down." },
      { who: 'wujing', text: "I was Curtain-Lifting General in the Hall of Divine Mists. I broke a crystal cup at the Peach Banquet." },
      { who: 'wujing', text: "They exiled me here, and every seventh day flying swords come and stab me in the side." },
      { who: 'wujing', text: "I eat the travellers who try to cross. Their nine skulls hang around my neck. A pilgrim is promised to me. I will not make it easy." },
      { who: 'bajie', text: "Why do I have to play against the new guy? Fine. Whoever loses carries the luggage." },
      { who: 'wukong', text: "He waits. He watches. He never throws you anything you want. Careful, brother." },
    ],
    win: [
      { who: 'wujing', text: "Enough. I yield. I'll carry the luggage, all of it, to the end of the West." },
      { who: 'bajie', text: "Best news I've had since the rice in Gao Village." },
      { who: 'narrator', text: "The skulls became a raft. The pilgrims crossed, and now there were four of them, five counting the horse." },
    ],
    lose: [
      { who: 'wujing', text: "The sands keep anyone who hurries. Be patient, monkey." },
    ],
  },
  {
    id: 'bone', num: 7, title: 'Thrice-Beaten White Bone Demon', zh: '三打白骨精', place: 'White Tiger Ridge', table: 'x-felt',
    hands: 4, minFaan: 1, goal: { type: 'tsumo', n: 1 }, reward: 150, unlocks: ['White Bone tiles'],
    opponents: [
      { id: 'bone1', profile: { personality: 'trickster', skill: 1 } },
      { id: 'bone2', profile: { personality: 'trickster', skill: 2 } },
      { id: 'bone3', profile: { personality: 'trickster', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "On White Tiger Ridge lived a demon made of nothing but bones. She had heard what every demon had heard: one bite of the Tang monk's flesh, and you live forever." },
      { who: 'bonedemon', text: "His disciples are monsters. His monkey has golden eyes. But the monk himself is soft-hearted, and soft hearts are easy to fool." },
      { who: 'bone1', text: "Good monks, you look so hungry! I've brought rice and fried noodles from my village. Sit, sit. Play a hand while it cools?" },
      { who: 'wukong', text: "Master, don't touch it. That girl is a corpse in a borrowed face. That 'rice' is maggots." },
      { who: 'tang', text: "Wukong! She is a kind girl. If you strike her, I'll recite the Tight-Band Spell." },
      { who: 'wukong', text: "Then I'll beat her without touching her. And I won't take a single thing she throws me." },
    ],
    win: [
      { who: 'bonedemon', text: "Maiden, mother, father… three faces, and you saw through every one. Curse those eyes of fire and gold!" },
      { who: 'narrator', text: "She dropped into a heap of white bones. On the spine were four words: Lady White Bone." },
      { who: 'tang', text: "…Wukong. I was wrong to doubt you." },
    ],
    lose: [
      { who: 'bone2', text: "Such a sweet old woman I am. Such a foolish little monkey you are." },
    ],
  },
  {
    id: 'redboy', num: 8, title: 'Red Boy and the Samadhi Fire', zh: '火雲洞', place: 'Fire Cloud Cave', table: 'x-lacquer',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 150, unlocks: ['Fire Cloud Cave table'],
    opponents: [
      { id: 'firelord', profile: { personality: 'greedy', skill: 1 } },
      { id: 'redboy', profile: { personality: 'trickster', skill: 2 } },
      { id: 'smokelord', profile: { personality: 'honors', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "Over a pine forest hung a red cloud, and in the cloud a little boy was crying for help, tied to a tree." },
      { who: 'redboy', text: "Uncle Monkey! You and my father, the Bull Demon King, are sworn brothers, so you're family. And family shares. Can I have your monk?" },
      { who: 'wukong', text: "Your father and I drank wine five hundred years ago, nephew. I'll still spank you." },
      { who: 'redboy', text: "Try it! I trained three hundred years on Flaming Mountain. My Samadhi Fire burns in water. You can't put it out!" },
      { who: 'bajie', text: "He plays like he fights. Wild, fast and all over the place." },
    ],
    win: [
      { who: 'narrator', text: "Guanyin came down on her lotus, put five golden hoops on the boy, and took him back to Potalaka as her attendant: Sudhana, the Child of Good Fortune." },
      { who: 'redboy', text: "…Fine. But I'm telling my mother." },
      { who: 'wukong', text: "Oh, I'm sure that'll come back to bite me." },
    ],
    lose: [
      { who: 'redboy', text: "Too hot for you, Uncle? Hee hee hee!" },
    ],
  },
  {
    id: 'flame', num: 9, title: 'The Flaming Mountain', zh: '火焰山', place: 'The Flaming Mountain', table: 'x-lacquer',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 180, unlocks: ['Flaming Mountain tiles'],
    opponents: [
      { id: 'jadeface', profile: { personality: 'flush', skill: 2 } },
      { id: 'ironfan', profile: { personality: 'balanced', skill: 2 } },
      { id: 'bull', profile: { personality: 'greedy', skill: 2 } },
    ],
    intro: [
      { who: 'narrator', text: "The road West ran into 800 li of fire. Nothing grows there. Nothing crosses. Copper melts on the ground." },
      { who: 'wukong', text: "There's a fan that puts it out: the Palm-Leaf Fan of Princess Iron Fan. One wave stops the fire. Two raise the wind. Three bring rain." },
      { who: 'ironfan', text: "YOU. You let that Bodhisattva take my son! You want my fan? I'll fan you fifty thousand li away!" },
      { who: 'bull', text: "Brother. Five hundred years. I hear you became a monk. I hear you shrank into a bug and flew down my wife's throat." },
      { who: 'wukong', text: "She drank the tea. I just happened to be in it. Sit down, brother. Let's play it fair this time." },
    ],
    win: [
      { who: 'narrator', text: "Forty-nine waves, and the Flaming Mountain went dark. The first rain in a thousand years hissed on the stones." },
      { who: 'ironfan', text: "Take it. Tell my son… tell him his mother still lights the lamp for him." },
      { who: 'bull', text: "Next time we meet, brother, we drink. No tiles." },
    ],
    lose: [
      { who: 'ironfan', text: "One wave. That's all it took. Enjoy the flight, monkey." },
    ],
  },
  {
    id: 'spider', num: 10, title: 'Cave of Silken Webs', zh: '盤絲洞', place: 'Cave of Silken Webs', table: 'x-silk',
    hands: 4, minFaan: 1, goal: { type: 'points', points: 2400 }, reward: 200, unlocks: ['Silken Web tiles'],
    opponents: [
      { id: 'spider1', profile: { personality: 'flush', skill: 2 } },
      { id: 'spider2', profile: { personality: 'honors', skill: 2 } },
      { id: 'spider3', profile: { personality: 'balanced', skill: 2 } },
    ],
    intro: [
      { who: 'narrator', text: "For once, the monk insisted on begging alms himself." },
      { who: 'tang', text: "You disciples always go for me. Let me do one humble thing on this journey." },
      { who: 'spider1', text: "A monk from the Tang court. Pale, gentle… meaty. Sisters, spin the threads. Our guest has arrived." },
      { who: 'bajie', text: "I'll rescue him! Right after the sisters finish bathing in the hot spring. I mean right now! Right now!" },
      { who: 'wukong', text: "Seven sisters, seven webs. You can't hold them off with small change. Go big or hang there with Master." },
    ],
    win: [
      { who: 'spider2', text: "Our webs… cut to ribbons. Sisters, run!" },
      { who: 'tang', text: "Next time, Wukong, you may beg the alms." },
      { who: 'wukong', text: "You said that last time, Master." },
    ],
    lose: [
      { who: 'spider3', text: "Struggle all you like. It only tightens." },
    ],
  },
  {
    id: 'mirror', num: 11, title: 'The True and False Monkey King', zh: '真假美猴王', place: 'Mount Potalaka', table: 'x-clouds',
    hands: 4, minFaan: 1, goal: { type: 'first' }, reward: 220,
    opponents: [
      { id: 'guanyin', profile: { personality: 'defensive', skill: 2 } },
      { id: 'sixear', profile: { personality: 'balanced', skill: 3 } },
      { id: 'tang', profile: { personality: 'balanced', skill: 1 } },
    ],
    intro: [
      { who: 'narrator', text: "Tang Sanzang sent Wukong away one too many times. While he sulked on Flower Fruit Mountain, a second Wukong beat the monk senseless and stole the luggage." },
      { who: 'sixear', text: "I am Sun Wukong. I carry the cudgel. I wear the golden band. I have the fiery eyes. Who are you?" },
      { who: 'wukong', text: "You stole my face. You struck my master. I'll take the rest back hand by hand." },
      { who: 'guanyin', text: "I recited the spell. You both screamed. The Heavenly Mirror shows two Great Sages. Even Hell's records cannot tell you apart. Then let the tiles decide." },
      { who: 'tang', text: "…I will play too. I would know my own disciple by how he plays." },
    ],
    win: [
      { who: 'buddha', text: "The Six-Eared Macaque hears everything for a thousand li and copies all that he hears. But a copy cannot see. Only the original sees." },
      { who: 'narrator', text: "The real Wukong's cudgel came down. The macaque turned into a bee and tried to fly, and the Buddha's alms bowl caught it." },
      { who: 'tang', text: "Wukong… I am sorry." },
      { who: 'wukong', text: "Let's just go, Master. The road's still long." },
    ],
    lose: [
      { who: 'sixear', text: "Who is the real Great Sage now?" },
    ],
  },
  {
    id: 'west', num: 12, title: 'Vulture Peak', zh: '靈山取經', place: 'Thunderclap Monastery', table: 'x-jade',
    hands: 8, minFaan: 1, goal: { type: 'first' }, reward: 500, unlocks: ['Buddha\'s Lotus tiles', 'Thunderclap Monastery table'],
    opponents: [
      { id: 'ananda', profile: { personality: 'defensive', skill: 3 } },
      { id: 'buddha', profile: { personality: 'balanced', skill: 3 } },
      { id: 'kasyapa', profile: { personality: 'flush', skill: 3 } },
    ],
    intro: [
      { who: 'narrator', text: "Fourteen years. A hundred and eight thousand li. Eighty tribulations." },
      { who: 'narrator', text: "The pilgrims stood at the foot of Vulture Peak, and the golden roofs of Thunderclap Monastery filled the sky." },
      { who: 'ananda', text: "Welcome, pilgrims from the East. Before we hand over the scriptures, there is the little matter of a gift for those who guard them…" },
      { who: 'wukong', text: "A gift? We walked a hundred and eight thousand li! We fought ninety demons! I'll give you a gift: a game you'll remember." },
      { who: 'buddha', text: "There was one tribulation still missing. Eighty-one is the number. Sit, Great Sage. Show me how far you have come since my palm." },
      { who: 'tang', text: "Wukong. Bajie. Wujing. This is the last table." },
    ],
    win: [
      { who: 'buddha', text: "Sun Wukong. You were born of stone and fought Heaven. You walked West and protected your master at every step. From today you are the Victorious Fighting Buddha." },
      { who: 'wukong', text: "…Master? Master, feel my head. The band — it's gone! It's gone!" },
      { who: 'bajie', text: "Do I get a title? Is there a banquet? Tell me there's a banquet." },
      { who: 'narrator', text: "And so the scriptures went East. But they say the Victorious Fighting Buddha still sits down for a hand now and then, against anyone bold enough to deal him in." },
    ],
    lose: [
      { who: 'buddha', text: "The road West is long. Walk it again." },
    ],
  },
];

export const chapter = (id: string) => CHAPTERS.find((c) => c.id === id);
