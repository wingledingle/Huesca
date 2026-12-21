// Plain-language explanations of every term the game uses.
import type { TileKind, VariantId } from '@pm/engine';

export interface Term {
  id: string;
  term: string;
  zh?: string;
  /** one line */
  short: string;
  /** a few sentences, shown when the term is opened */
  long: string;
  tiles?: TileKind[];
  /** which variant the term belongs to (none = all) */
  variant?: VariantId;
  group: 'Tiles' | 'Play' | 'Winning' | 'Scoring' | 'Strategy' | 'Riichi' | 'Sichuan' | 'Taiwanese' | 'Bohr mode';
}

export const GLOSSARY: Term[] = [
  // ---------------------------------------------------------------- tiles
  { id: 'suits', group: 'Tiles', term: 'Suits', zh: '萬 筒 條', short: 'Characters, Dots and Bamboo, each numbered 1 to 9.',
    long: 'Most tiles belong to one of three suits: Characters (萬, a number written above the character for ten thousand), Dots (筒, circles) and Bamboo (條, sticks). Each suit runs 1 to 9 with four copies of every tile. In this game the 1 of Bamboo is drawn as a peach.',
    tiles: ['m1', 'm5', 'p3', 'p9', 's1', 's7'] },
  { id: 'honors', group: 'Tiles', term: 'Honor tiles', zh: '字牌', short: 'Winds and dragons. They have no numbers, so they can never form a run.',
    long: 'There are four winds (East 東, South 南, West 西, North 北) and three dragons (Red 中, Green 發, White, the empty frame). Four copies of each. Honors can only be used in pairs, pungs and kongs, never in chows.',
    tiles: ['we', 'ws', 'ww', 'wn', 'dr', 'dg', 'dw'] },
  { id: 'terminals', group: 'Tiles', term: 'Terminals', short: 'The 1s and 9s of each suit.',
    long: 'Terminals are the 1 and 9 of each suit. They are harder to use in runs than middle tiles (a 1 can only be part of 1-2-3), so they are usually the first suited tiles to go. Several hands reward collecting them.',
    tiles: ['m1', 'm9', 'p1', 'p9', 's1', 's9'] },
  { id: 'flowers', group: 'Tiles', term: 'Flowers and Seasons', zh: '花', short: 'Bonus tiles. Set them aside, draw a replacement, and they may add points.',
    long: 'Hong Kong and Taiwanese mahjong add eight bonus tiles. When you draw one it is placed face up beside your hand automatically and you draw again. Your own seat\'s flower or season (East = 1, South = 2, and so on) is worth a bonus.',
    tiles: ['f1', 'f2', 'x1', 'x2'] },
  { id: 'wall', group: 'Tiles', term: 'Wall', short: 'The face-down stack everyone draws from. The counter in the middle shows how many are left.',
    long: 'All tiles start shuffled in the wall. Each turn begins by drawing from it. When it runs out before anyone wins, the hand ends in a draw. In Riichi the last 14 tiles are the dead wall and are never drawn normally.' },

  // ---------------------------------------------------------------- play
  { id: 'turn', group: 'Play', term: 'Draw and discard', short: 'Each turn: take one tile, then throw one away. You always hold 13 (16 in Taiwanese).',
    long: 'On your turn you draw a tile (the game does it for you and puts it on the right of your hand). Then you choose one tile to discard into the middle. Tap a tile once to select it and again to discard it.' },
  { id: 'meld', group: 'Play', term: 'Set (meld)', short: 'A group of three tiles: a chow or a pung. Kongs count as sets too.',
    long: 'A winning hand is made of sets plus one pair. A set is either a chow (three in a row in one suit), a pung (three identical tiles) or a kong (four identical tiles). Sets you claim from discards are laid face up and are called exposed.' },
  { id: 'chow', group: 'Play', term: 'Chow', zh: '吃', short: 'Three tiles in a row in one suit, like 3-4-5 of Dots.',
    long: 'A chow is a run of three consecutive tiles in the same suit. You may claim a discard to complete a chow only from the player on your left (the one who plays just before you). Honors can never form chows. Sichuan and Riichi-style defensive play limit how often you want to do this.',
    tiles: ['p3', 'p4', 'p5'] },
  { id: 'pung', group: 'Play', term: 'Pung', zh: '碰', short: 'Three identical tiles. You can claim one from anyone\'s discard.',
    long: 'A pung is three of the same tile. If you hold a pair and anyone discards the third copy, you can call pung, take it, lay the set face up, and discard. Play then continues from you, which can skip other players\' turns.',
    tiles: ['dr', 'dr', 'dr'] },
  { id: 'kong', group: 'Play', term: 'Kong', zh: '槓', short: 'All four copies of a tile. You draw an extra tile to make up for it.',
    long: 'A kong is four identical tiles. You can claim the fourth from a discard, add it to a pung you already exposed, or declare four you drew yourself (a concealed kong). Because a kong uses four tiles but counts as one set, you immediately draw a replacement tile.',
    tiles: ['s5', 's5', 's5', 's5'] },
  { id: 'claim', group: 'Play', term: 'Claiming a discard', short: 'Taking someone\'s discard to finish a set or to win. Buttons appear when you can.',
    long: 'When a discard would complete a set or your whole hand, buttons appear: Mahjong/Ron (win), Kong, Pung, Chow or Pass. A win beats a pung or kong, which beats a chow. You have a few seconds to decide.' },
  { id: 'exposed', group: 'Play', term: 'Concealed vs exposed', short: 'Sets you made yourself are concealed; claimed sets are exposed.',
    long: 'A hand with no claimed sets is fully concealed (closed). Many scoring patterns are worth more, or only allowed, when the hand is concealed, because it hides your plan from the others. Claiming makes your hand faster but tells everyone what you are collecting.' },
  { id: 'dealer', group: 'Play', term: 'Dealer', zh: '莊', short: 'The East seat. Usually wins and loses more, and keeps the deal by winning.',
    long: 'The dealer sits East and starts the hand with 14 tiles. In Riichi and Taiwanese the dealer earns more for winning and keeps the deal while winning; in Hong Kong the deal passes when someone else wins. The yellow wind marker shows the dealer.' },
  { id: 'winds', group: 'Play', term: 'Seat wind and round wind', short: 'Your seat has a wind; so does the round. Pungs of either are worth extra.',
    long: 'Each seat is a wind: the dealer is East, then South, West and North going round. The whole round also has a wind (shown top-left, starting with East). A pung of your seat wind or the round wind scores a bonus; holding both makes it worth double.' },
  { id: 'draw', group: 'Play', term: 'Exhaustive draw', zh: '流局', short: 'The wall ran out and nobody won.',
    long: 'If the wall is used up with no winner, the hand is a draw. In Hong Kong nobody pays. In Riichi, players who were not ready pay those who were. In Sichuan, players still holding a void-suit tile, or not ready, pay the rest.' },

  // ---------------------------------------------------------------- winning
  { id: 'win', group: 'Winning', term: 'Winning hand', zh: '胡', short: 'Four sets and a pair (five sets and a pair in Taiwanese).',
    long: 'You win by completing a hand of four sets plus one pair: 14 tiles counting the winning tile. Taiwanese uses 17 tiles: five sets plus a pair. Special shapes like seven pairs or thirteen orphans also count in some variants. You also need at least the minimum score, if the table has one.',
    tiles: ['m1', 'm2', 'm3', 'p4', 'p4', 'p4', 's6', 's7', 's8', 'we', 'we', 'we', 'dr', 'dr'] },
  { id: 'pair', group: 'Winning', term: 'Pair (eyes)', zh: '將', short: 'Two identical tiles. Every winning hand needs exactly one.',
    long: 'The pair is the one two-tile group in a winning hand. Any two identical tiles can be the pair, though some variants restrict it (Sichuan\'s 將對 bonus wants 2s, 5s and 8s).' },
  { id: 'tenpai', group: 'Winning', term: 'Ready (tenpai)', zh: '聽牌', short: 'One tile away from winning. The tiles that would finish your hand are your waits.',
    long: 'When a single tile would complete your hand you are ready, or tenpai. The game shows "Ready! Waiting on" with the tiles that would win. Being ready with many live waits is how you win often.' },
  { id: 'waits', group: 'Winning', term: 'Waits', short: 'The tile kinds that would complete your hand.',
    long: 'If you hold 4-5 of Bamboo, you are waiting on 3 or 6 of Bamboo: a two-sided wait, the best kind. Holding 1-2 waits only on 3 (an edge wait), and 4-6 waits only on 5 (a middle wait). More wait kinds, and more live copies of them, means more chances to win.',
    tiles: ['s4', 's5'] },
  { id: 'selfdraw', group: 'Winning', term: 'Self-draw', zh: '自摸', short: 'Winning with a tile you drew yourself. Everyone pays you.',
    long: 'If the tile that completes your hand is one you drew from the wall, you win by self-draw (zimo, or tsumo in Riichi). All three other players pay. Self-draw often scores a little extra.' },
  { id: 'ron', group: 'Winning', term: 'Winning on a discard', zh: '食糊 / 榮', short: 'Claiming someone\'s discard to win. Usually that player pays it all.',
    long: 'If another player discards your winning tile you can claim it (Mahjong in Hong Kong, Ron in Riichi). In most variants the player who discarded it pays the whole win. In Hong Kong they pay double, and the others pay nothing.' },
  { id: 'dealin', group: 'Winning', term: 'Dealing in', short: 'Discarding the tile someone else wins on. It costs you the most.',
    long: 'When your discard gives another player the win you have dealt in, and you usually pay their whole score. Avoiding deal-ins is half of strong play: discard tiles that are safe when someone looks close to winning.' },

  // ---------------------------------------------------------------- scoring
  { id: 'faan', group: 'Scoring', term: 'Faan', zh: '番', variant: 'hk', short: 'Hong Kong scoring points. Each pattern in your hand adds faan; more faan doubles the payout.',
    long: 'Your winning hand is checked for patterns (a dragon pung, a full flush, self-draw...). Each is worth some faan. The total is converted to points, roughly doubling every faan up to a limit. The result screen lists every pattern you scored.' },
  { id: 'minfaan', group: 'Scoring', term: 'Minimum faan', short: 'Your hand must score at least this much to be allowed to win.',
    long: 'Many tables require a minimum score to declare a win (shown at the top as "Min 1 faan"). A hand that is complete but scores less does not count, so you need at least one scoring pattern. Common cheap ones: self-draw, a pung of dragons or of your wind, or no claimed sets.' },
  { id: 'limit', group: 'Scoring', term: 'Limit hand', short: 'A very rare hand worth the maximum payout.',
    long: 'Some hands, like thirteen orphans, all honors or four concealed pungs, score the maximum straight away. In Riichi these are called yakuman.' },
  { id: 'sevenpairs', group: 'Scoring', term: 'Seven pairs', zh: '七對', short: 'A special winning shape: seven different pairs.',
    long: 'Instead of four sets and a pair, seven pairs also wins in Hong Kong, Riichi and Sichuan. It must be fully concealed.',
    tiles: ['m2', 'm2', 'p5', 'p5', 's3', 's3', 's9', 's9', 'we', 'we', 'dr', 'dr', 'm7', 'm7'] },
  { id: 'orphans', group: 'Scoring', term: 'Thirteen orphans', zh: '十三么', short: 'One of every terminal and honor, plus one extra. A limit hand.',
    long: 'Hold one each of the 1 and 9 of every suit and one of every honor (13 tiles), plus a pair of any of them. Worth the limit in Hong Kong and yakuman in Riichi.' },
  { id: 'flush', group: 'Scoring', term: 'Flush', zh: '混一色 / 清一色', short: 'Half flush: one suit plus honors. Full flush: one suit only. Both score big.',
    long: 'A half flush uses tiles from a single suit plus honors. A full flush uses one suit and nothing else, and is one of the most valuable ordinary hands in every variant.' },
  { id: 'allpungs', group: 'Scoring', term: 'All pungs', zh: '對對胡', short: 'A hand made of pungs and kongs with no chows.',
    long: 'If every set in your hand is a pung or kong you score All Pungs (toitoi in Riichi). It is easier than it sounds when you hold several pairs, because pairs can be pung-ed from anyone.' },

  // ---------------------------------------------------------------- strategy
  { id: 'shanten', group: 'Strategy', term: 'Shanten (tiles away)', short: 'How many more useful tiles you need before you are ready.',
    long: 'Shanten counts how far your hand is from ready. 0 means ready (tenpai), 1 means one useful tile away from ready, and so on. A good discard never increases it.' },
  { id: 'live', group: 'Strategy', term: 'Live tiles', short: 'Copies of a tile that are still unseen, so could still be drawn.',
    long: 'There are four of each tile. Subtract the copies you can see (your hand, everyone\'s discards, exposed sets, dora indicators) and the rest are live. A wait on a tile with three live copies is far better than one where all four are already gone. Counting live tiles is the mahjong version of counting cards.' },
  { id: 'outs', group: 'Strategy', term: 'Useful draws (outs)', short: 'All live tiles that would improve your hand. More outs = faster hand.',
    long: 'For any hand, some draws move you closer to winning. Add up the live copies of all of them and you get your outs. Choosing the discard that keeps the most live outs is the core of tile efficiency.' },
  { id: 'safe', group: 'Strategy', term: 'Safe tile', short: 'A tile that cannot, or almost cannot, be the winning tile for a threatening player.',
    long: 'A tile a player has already discarded can never win for them in Riichi (furiten) and rarely does elsewhere. Honors with several copies visible, and tiles that are suji to their discards (see below), are also safer. When someone looks ready, switch to discarding safe tiles.' },
  { id: 'suji', group: 'Strategy', term: 'Suji', short: 'Tiles three apart. If a player threw a 4, then 1 and 7 of that suit are safer against them.',
    long: 'A two-sided wait like 2-3 wins on 1 or 4. So if a player already discarded a 4, they would be furiten on that wait, and the 1 becomes safer against them. The pairs 1-4-7, 2-5-8 and 3-6-9 are suji of each other.' },
  { id: 'tells', group: 'Strategy', term: 'Reading discards', short: 'What a player throws away hints at what they keep.',
    long: 'Someone discarding every Dots and Bamboo tile is probably building a Characters flush. Someone who suddenly discards a middle tile they had been keeping is probably close. Claims are the loudest tell of all.' },

  // ---------------------------------------------------------------- riichi
  { id: 'riichi', group: 'Riichi', variant: 'riichi', term: 'Riichi', zh: '立直', short: 'Declare you are ready with a closed hand. +1 han, but your hand is locked.',
    long: 'When your closed hand is ready you may declare riichi by discarding sideways and putting up a 1,000-point stick. It adds one han and lets you score hidden dora, but from then on you must discard every tile you draw unless it wins.' },
  { id: 'yaku', group: 'Riichi', variant: 'riichi', term: 'Yaku', zh: '役', short: 'A scoring pattern. In Riichi you cannot win without at least one.',
    long: 'Riichi requires at least one yaku to win, and dora do not count. Common ones: riichi, self-draw with a closed hand, all simples (no 1s, 9s or honors), a pung of dragons or your wind, pinfu (all runs, two-sided wait).' },
  { id: 'han', group: 'Riichi', variant: 'riichi', term: 'Han', zh: '飜', short: 'Riichi\'s scoring unit. Each yaku and each dora adds han.',
    long: 'Han roughly double the score each time. 5 han is mangan, 6-7 haneman, 8-10 baiman, 11-12 sanbaiman, 13+ or a special hand is yakuman.' },
  { id: 'fu', group: 'Riichi', variant: 'riichi', term: 'Fu', zh: '符', short: 'Minipoints for hand details. Only matters below 5 han.',
    long: 'Fu are added for things like concealed pungs, honor pairs, closed wins and awkward waits, then rounded up. Together with han they set the payment. You can mostly ignore fu as a beginner.' },
  { id: 'dora', group: 'Riichi', variant: 'riichi', term: 'Dora', zh: 'ドラ', short: 'Bonus tiles. Each one in your winning hand adds 1 han.',
    long: 'The face-up indicator tile (top of the screen) points to the dora: the next tile in order. If the indicator is 4 of Dots, the dora is 5 of Dots; after 9 comes 1; winds go E→S→W→N→E, dragons White→Green→Red→White. Kongs reveal extra indicators. Red fives are dora too.' },
  { id: 'furiten', group: 'Riichi', variant: 'riichi', term: 'Furiten', zh: '振聽', short: 'If you ever discarded one of your winning tiles, you can only win by self-draw.',
    long: 'You may not win on someone\'s discard if any of your waits is in your own discard pile, or if you passed on a winning tile since your last turn. You can still win with a tile you draw yourself.' },
  { id: 'ippatsu', group: 'Riichi', variant: 'riichi', term: 'Ippatsu', zh: '一發', short: 'Winning within one go-around after declaring riichi: +1 han.',
    long: 'If you win before your next discard after declaring riichi, and nobody claimed a tile in between, you earn an extra han.' },
  { id: 'honba', group: 'Riichi', variant: 'riichi', term: 'Honba and riichi sticks', zh: '本場', short: 'Counters for repeat hands and riichi deposits. The next winner collects them.',
    long: 'Each time the dealer repeats, a honba counter is added: the next win pays 300 extra. Riichi deposits that were not won stay on the table and go to the next winner.' },

  // ---------------------------------------------------------------- sichuan
  { id: 'void', group: 'Sichuan', variant: 'sichuan', term: 'Void suit', zh: '定缺', short: 'Pick one suit at the start; you must get rid of all of it before you can win.',
    long: 'Sichuan has no honors, so every hand is Characters, Dots and Bamboo. At the start each player secretly picks one suit to void. You must discard those tiles first, and you cannot win while holding any. Usually pick the suit you hold fewest of.' },
  { id: 'bloody', group: 'Sichuan', variant: 'sichuan', term: 'Bloody battle', zh: '血戰到底', short: 'The hand does not end at the first win. The others keep playing until three have won or the wall is empty.',
    long: 'When someone wins they are paid and leave the hand; the remaining players keep going. Several players can win the same discard. It ends when only one player is left or the wall runs out.' },
  { id: 'fan', group: 'Sichuan', variant: 'sichuan', term: 'Fan', zh: '番', short: 'Sichuan scoring unit: each fan doubles the payment, up to a cap.',
    long: 'A plain win is 0 fan. All pungs, seven pairs, a full flush, each 根 (four of a tile) and self-draw add fan. Payment doubles per fan, capped at 5.' },
  { id: 'gen', group: 'Sichuan', variant: 'sichuan', term: 'Gen', zh: '根', short: 'Holding all four copies of a tile: +1 fan each.',
    long: 'Each set of four identical tiles in your winning hand, whether declared as a kong or not, adds one fan.' },
  { id: 'kongpay', group: 'Sichuan', variant: 'sichuan', term: 'Wind and rain', zh: '刮風下雨', short: 'Kongs are paid immediately: wind for exposed, rain for concealed.',
    long: 'Making a kong earns points on the spot. A concealed kong ("rain") is paid by every player still in the hand; claiming a kong from a discard is paid by the discarder.' },
  { id: 'chadajiao', group: 'Sichuan', variant: 'sichuan', term: 'Checking at the end', zh: '查花豬 / 查大叫', short: 'At a draw, players holding void tiles or not ready pay the others.',
    long: 'If the wall runs out, anyone still holding a void-suit tile (a "flower pig") pays everyone else, and anyone not ready pays the ready players what they could have won.' },

  // ---------------------------------------------------------------- taiwan
  { id: 'tai', group: 'Taiwanese', variant: 'taiwan', term: 'Tai', zh: '台', short: 'Taiwanese scoring unit. Each tai adds a fixed amount to the base payment.',
    long: 'Unlike faan, tai add up linearly: the payment is a base plus a fixed amount per tai. Concealed self-draw, dragon pungs, flushes, flowers and being the dealer all add tai.' },
  { id: 'sixteen', group: 'Taiwanese', variant: 'taiwan', term: 'Sixteen-tile hand', zh: '十六張', short: 'You hold 16 tiles and win with five sets and a pair.',
    long: 'Taiwanese mahjong deals 16 tiles instead of 13. A winning hand needs five sets and a pair. Hands are bigger and slower, so flowers and patience matter more.' },

  // ---------------------------------------------------------------- bohr
  { id: 'bohr', group: 'Bohr mode', term: 'Bohr mode', short: 'Training mode that builds instinctive, fast, correct play through instant feedback.',
    long: 'Named after Niels Bohr\'s observation that the gunslinger who reacts beats the one who draws first: reacting is faster than deciding. Bohr mode grades every discard and call against the best play as it happens, times how fast you act, and shows live-tile counts and danger at first. As your accuracy rises, the aids fade until you are reading the table on reflex.' },
  { id: 'grade', group: 'Bohr mode', term: 'Discard grades', short: 'Green: best play. Amber: close. Red: a clear mistake.',
    long: 'After each discard Bohr mode compares your choice with the best discard for your hand: the one that keeps you closest to ready with the most live outs, without throwing a dangerous tile when someone is threatening. A red grade shows the better tile and why.' },
];

export const term = (id: string) => GLOSSARY.find((t) => t.id === id);
export const GROUPS: Term['group'][] = ['Tiles', 'Play', 'Winning', 'Scoring', 'Strategy', 'Riichi', 'Sichuan', 'Taiwanese', 'Bohr mode'];
