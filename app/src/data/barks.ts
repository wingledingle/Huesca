// Short lines characters say during a match.
export type BarkEvent = 'win' | 'tsumo' | 'claim' | 'riichi' | 'dealtIn' | 'start';

type Lines = Partial<Record<BarkEvent, string[]>>;

const GENERIC: Lines = {
  start: ['Let the tiles decide.', 'Shuffle well, pilgrim.'],
  win: ['Mahjong!', 'That one was mine.'],
  tsumo: ['Drawn by my own hand!', 'Heaven sends what I need.'],
  claim: ['I\'ll take that.', 'Thank you kindly.'],
  riichi: ['I am ready.'],
  dealtIn: ['Careless.', 'You fed me that one.'],
};

const BY_CHAR: Record<string, Lines> = {
  wukong: {
    start: ['Old Monkey is bored. Deal!', 'One somersault and this game is mine.'],
    win: ['Ha! Equal to Heaven, equal to this!', 'Too slow, too slow!'],
    tsumo: ['Pulled it out of thin air!', 'Seventy-two transformations and THAT is the one!'],
    claim: ['Mine! Monkey fingers are quick.', 'Grabbed it!'],
    riichi: ['The cudgel is raised.'],
    dealtIn: ['You thought Old Monkey wasn\'t watching?'],
  },
  tang: {
    start: ['May we all play with a peaceful heart.', 'Amitabha. Let us begin.'],
    win: ['Amitabha... I believe that is a win?', 'Forgive me. The tiles were kind.'],
    tsumo: ['A gift from the Buddha.'],
    claim: ['If no one minds, I will take this.'],
    dealtIn: ['Thank you, kind soul.'],
  },
  bajie: {
    start: ['Is there food after this? There should be food after this.', 'I play better on a full stomach. Just saying.'],
    win: ['Ha! Pigsy eats tonight!', 'Pay up, pay up, I\'m hungry!'],
    tsumo: ['Even a pig finds a peach sometimes!'],
    claim: ['Mine! Mine! Gimme!', 'Ooh, I was waiting for that!', 'Snack time!'],
    riichi: ['Pigsy is ready! Probably!'],
    dealtIn: ['Delicious! Feed me another!'],
  },
  wujing: {
    start: ['I will play steadily.', 'Sandy is ready.'],
    win: ['A quiet win.', 'Patience pays.'],
    claim: ['I\'ll take it. Calmly.'],
    dealtIn: ['Sorry. It was there.'],
  },
  dragonhorse: { win: ['The dragon wins.', 'Swift as the western sea.'], claim: ['Taken.'], start: ['...'] },
  aoguang: {
    start: ['Welcome to the Crystal Palace. Mind the tide.'],
    win: ['The sea always collects its debts.'],
    tsumo: ['Washed in by the waves.'],
    claim: ['The ocean takes what floats by.'],
    dealtIn: ['You threw that into my sea, little fish.'],
  },
  erlang: {
    start: ['My third eye sees your hand.'],
    win: ['Nothing escapes the third eye.'],
    claim: ['I saw that coming.'],
    riichi: ['Heaven\'s net is cast.'],
    dealtIn: ['I saw it before you threw it.'],
  },
  nezha: { start: ['Fire wheels, ready!'], win: ['Burned through!', 'Lotus prince wins!'], claim: ['Got it!'], dealtIn: ['Too easy!'] },
  redboy: {
    start: ['My fire is hotter than your luck.'],
    win: ['Burn! Samadhi fire!', 'Ha! Ashes!'],
    tsumo: ['I make my own fire!'],
    claim: ['Feed the flames!'],
    riichi: ['Everything is about to burn.'],
    dealtIn: ['You handed me the match!'],
  },
  ironfan: {
    start: ['You want my fan? Win it.'],
    win: ['One wave of the fan.', 'Blown away.'],
    claim: ['I\'ll be taking that.'],
    dealtIn: ['Thank you, darling.'],
  },
  bull: {
    start: ['The Bull Demon King does not lose.'],
    win: ['Trampled!', 'Bow to the Bull!'],
    claim: ['MINE.'],
    dealtIn: ['Foolish.'],
  },
  bonedemon: {
    start: ['Such a lovely table... such lovely players.'],
    win: ['Your bones are mine.', 'Too trusting, monk.'],
    tsumo: ['I took it from the grave.'],
    claim: ['How generous.'],
    dealtIn: ['You never learn, do you?'],
  },
  guanyin: {
    start: ['Play with compassion.'],
    win: ['Mercy, and a win.'],
    claim: ['A small kindness from you.'],
    dealtIn: ['A lesson, freely given.'],
  },
  buddha: {
    start: ['Everything you play is within my palm.'],
    win: ['You never left my palm.'],
    tsumo: ['It was always here.'],
    claim: ['Accepted.'],
    riichi: ['Stillness.'],
    dealtIn: ['The wheel turns.'],
  },
  spider1: { start: ['Sit. Stay a while.'], win: ['Caught in the web.'], claim: ['Tangled.'], dealtIn: ['You flew right in.'] },
  spider2: { win: ['Another fly.'], claim: ['Sticky fingers.'] },
  spider3: { win: ['Wrapped up.'], claim: ['Mine now.'] },
  jade: { start: ['Heaven presides.'], win: ['By imperial decree.'], claim: ['The throne accepts.'] },
  giant: { start: ['I am the vanguard!'], win: ['CRUSHED!'], claim: ['GIVE.'] },
  ananda: { win: ['Fortune favours the disciple.'], claim: ['A humble claim.'] },
  kasyapa: { win: ['As expected.'], claim: ['Taken.'] },
};

export function bark(charId: string, e: BarkEvent): string | null {
  const lines = BY_CHAR[charId]?.[e] ?? GENERIC[e];
  if (!lines?.length) return null;
  return lines[Math.floor(Math.random() * lines.length)];
}
