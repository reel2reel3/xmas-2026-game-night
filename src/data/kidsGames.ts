export interface ToddlerPeekabooItem {
  id: string;
  prompt: string;
  soundClue: string;
  bigEmoji: string;
  revealName: string;
  bgColor: string;
  celebration: string;
}

export interface ToddlerColorItem {
  id: string;
  colorName: string;
  colorHex: string;
  prompt: string;
  items: { emoji: string; label: string }[];
}

export interface JuniorISpyItem {
  id: string;
  title: string;
  targetEmoji: string;
  targetName: string;
  grid: string[];
  correctCount: number;
}

export interface JuniorCharadesItem {
  id: string;
  prompt: string;
  emoji: string;
  hint: string;
}

export interface JuniorRiddleItem {
  id: string;
  riddle: string;
  answer: string;
  emoji: string;
  hint: string;
}

export interface TeenTriviaItem {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  category: string;
  funFact: string;
}

export interface TeenWouldYouRatherItem {
  id: string;
  optionA: string;
  optionB: string;
  emojiA: string;
  emojiB: string;
  category: string;
}

export interface TeenFiveSecondItem {
  id: string;
  prompt: string;
  category: string;
  sampleAnswers: string[];
}

export interface LittleQuizItem {
  id: string;
  question: string;
  emoji: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  category: string;
  funFact: string;
}

export interface LittleTrueFalseItem {
  id: string;
  statement: string;
  emoji: string;
  isTrue: boolean;
  explanation: string;
  category: string;
}

export interface LittleOddOneOutItem {
  id: string;
  prompt: string;
  items: { emoji: string; label: string }[];
  oddIndex: 0 | 1 | 2 | 3;
  reason: string;
}

export interface TeenHigherLowerItem {
  id: string;
  category: string;
  prompt: string;
  anchorLabel: string;
  anchorValue: string;
  challengerLabel: string;
  challengerValue: string;
  answer: 'higher' | 'lower';
  funFact: string;
}

export interface TeenEmojiDecodeItem {
  id: string;
  emojis: string;
  category: string;
  hint: string;
  answer: string;
}

export interface TeenFactOrCapItem {
  id: string;
  statement: string;
  isFact: boolean;
  explanation: string;
  category: string;
}

// ============================================================================
// AGE 2–3: TODDLER PEEK-A-BOO (16 joyful cards)
// ============================================================================
export const TODDLER_PEEKABOO: ToddlerPeekabooItem[] = [
  {
    id: 'tp-1',
    prompt: 'Who says MOO?',
    soundClue: 'MOOOOO!',
    bigEmoji: '🐮',
    revealName: 'Cow!',
    bgColor: '#2563EB',
    celebration: 'Yay! Mooo says the Cow!',
  },
  {
    id: 'tp-2',
    prompt: 'Who says WOOF WOOF?',
    soundClue: 'WOOF! WOOF!',
    bigEmoji: '🐶',
    revealName: 'Puppy Dog!',
    bgColor: '#D97706',
    celebration: 'Good job! Woof woof Puppy!',
  },
  {
    id: 'tp-3',
    prompt: 'Who says MEOW?',
    soundClue: 'MEEE-OW!',
    bigEmoji: '🐱',
    revealName: 'Kitty Cat!',
    bgColor: '#EC4899',
    celebration: 'Purr-fect! Meow Kitty!',
  },
  {
    id: 'tp-4',
    prompt: 'Who says QUACK QUACK?',
    soundClue: 'QUACK! QUACK!',
    bigEmoji: '🦆',
    revealName: 'Duck!',
    bgColor: '#0EA5E9',
    celebration: 'Splash! Quack quack Duck!',
  },
  {
    id: 'tp-5',
    prompt: 'Who says OINK OINK?',
    soundClue: 'OINK! OINK!',
    bigEmoji: '🐷',
    revealName: 'Piggy!',
    bgColor: '#F472B6',
    celebration: 'Snort snort! Silly Piggy!',
  },
  {
    id: 'tp-6',
    prompt: 'Who says ROAR?!',
    soundClue: 'ROOOOAR!',
    bigEmoji: '🦁',
    revealName: 'Lion!',
    bgColor: '#EA580C',
    celebration: 'BIG ROAR! Go Lion!',
  },
  {
    id: 'tp-7',
    prompt: 'Who says RIBBIT RIBBIT?',
    soundClue: 'RIBBIT! HOP!',
    bigEmoji: '🐸',
    revealName: 'Frog!',
    bgColor: '#16A34A',
    celebration: 'Hop hop hop like a Frog!',
  },
  {
    id: 'tp-8',
    prompt: 'Who says BAA BAA?',
    soundClue: 'BAAAAA!',
    bigEmoji: '🐑',
    revealName: 'Sheep!',
    bgColor: '#6366F1',
    celebration: 'Fluffy little Sheep! Baa!',
  },
  {
    id: 'tp-9',
    prompt: 'Who says HO HO HO?!',
    soundClue: 'HO! HO! HO!',
    bigEmoji: '🎅',
    revealName: 'Santa Claus!',
    bgColor: '#C81D25',
    celebration: 'Merry Christmas! Ho Ho Ho!',
  },
  {
    id: 'tp-10',
    prompt: 'Who has a shiny red nose?',
    soundClue: 'JINGLE! JINGLE!',
    bigEmoji: '🦌',
    revealName: 'Reindeer!',
    bgColor: '#B45309',
    celebration: 'Go Rudolph the Reindeer!',
  },
  {
    id: 'tp-11',
    prompt: 'Who says CHOO CHOO?',
    soundClue: 'CHOO! CHOO!',
    bigEmoji: '🚂',
    revealName: 'Train!',
    bgColor: '#1D4ED8',
    celebration: 'All aboard the Choo-Choo Train!',
  },
  {
    id: 'tp-12',
    prompt: 'Who says BEEP BEEP?',
    soundClue: 'BEEP! BEEP!',
    bigEmoji: '🚗',
    revealName: 'Car!',
    bgColor: '#DC2626',
    celebration: 'Vroom vroom! Beep beep!',
  },
  {
    id: 'tp-13',
    prompt: 'Who says HOOT HOOT at night?',
    soundClue: 'HOOT! HOOT!',
    bigEmoji: '🦉',
    revealName: 'Owl!',
    bgColor: '#7C3AED',
    celebration: 'Whoo-whoo! Clever Owl!',
  },
  {
    id: 'tp-14',
    prompt: 'Who is made of cold snow?',
    soundClue: 'BRRRR!',
    bigEmoji: '⛄',
    revealName: 'Snowman!',
    bgColor: '#0284C7',
    celebration: 'Brrr! Hello Mr. Snowman!',
  },
  {
    id: 'tp-15',
    prompt: 'Who says STOMP STOMP ROAR?',
    soundClue: 'STOMP! ROAR!',
    bigEmoji: '🦖',
    revealName: 'Dinosaur!',
    bgColor: '#15803D',
    celebration: 'Big Dinosaur stomp!',
  },
  {
    id: 'tp-16',
    prompt: 'Who twinkles up in the sky?',
    soundClue: 'TWINKLE! TWINKLE!',
    bigEmoji: '⭐',
    revealName: 'Star!',
    bgColor: '#CA8A04',
    celebration: 'Twinkle twinkle little Star!',
  },
];

// ============================================================================
// AGE 2–3: TODDLER COLOR FINDER (10 giant color cards)
// ============================================================================
export const TODDLER_COLORS: ToddlerColorItem[] = [
  {
    id: 'tc-1',
    colorName: 'RED',
    colorHex: '#DC2626',
    prompt: 'Can you point to something RED in the room?',
    items: [
      { emoji: '🍎', label: 'Apple' },
      { emoji: '🎅', label: 'Santa Hat' },
      { emoji: '🍓', label: 'Strawberry' },
      { emoji: '🚒', label: 'Fire Truck' },
    ],
  },
  {
    id: 'tc-2',
    colorName: 'GREEN',
    colorHex: '#16A34A',
    prompt: 'Can you find something GREEN?',
    items: [
      { emoji: '🎄', label: 'Christmas Tree' },
      { emoji: '🐸', label: 'Frog' },
      { emoji: '🦖', label: 'Dinosaur' },
      { emoji: '🍏', label: 'Green Apple' },
    ],
  },
  {
    id: 'tc-3',
    colorName: 'BLUE',
    colorHex: '#2563EB',
    prompt: 'Can you spot something BLUE?',
    items: [
      { emoji: '🐳', label: 'Whale' },
      { emoji: '🫐', label: 'Blueberries' },
      { emoji: '❄️', label: 'Snowflake' },
      { emoji: '🧢', label: 'Blue Hat' },
    ],
  },
  {
    id: 'tc-4',
    colorName: 'YELLOW',
    colorHex: '#EAB308',
    prompt: 'Can you find something bright YELLOW?',
    items: [
      { emoji: '⭐', label: 'Star' },
      { emoji: '🍌', label: 'Banana' },
      { emoji: '☀️', label: 'Sun' },
      { emoji: '🐥', label: 'Baby Chick' },
    ],
  },
  {
    id: 'tc-5',
    colorName: 'ORANGE',
    colorHex: '#EA580C',
    prompt: 'Can you find something ORANGE?',
    items: [
      { emoji: '🍊', label: 'Orange' },
      { emoji: '🥕', label: 'Carrot' },
      { emoji: '🦊', label: 'Fox' },
      { emoji: '🎃', label: 'Pumpkin' },
    ],
  },
  {
    id: 'tc-6',
    colorName: 'PURPLE',
    colorHex: '#9333EA',
    prompt: 'Can you point to something PURPLE?',
    items: [
      { emoji: '🍇', label: 'Grapes' },
      { emoji: '🦄', label: 'Unicorn' },
      { emoji: '👾', label: 'Purple Monster' },
      { emoji: '☂️', label: 'Umbrella' },
    ],
  },
  {
    id: 'tc-7',
    colorName: 'PINK',
    colorHex: '#EC4899',
    prompt: 'Can you find something PINK?',
    items: [
      { emoji: '🐷', label: 'Piggy' },
      { emoji: '🦩', label: 'Flamingo' },
      { emoji: '🧁', label: 'Cupcake' },
      { emoji: '🎀', label: 'Pink Bow' },
    ],
  },
  {
    id: 'tc-8',
    colorName: 'WHITE',
    colorHex: '#F8FAFC',
    prompt: 'Can you find something snowy WHITE?',
    items: [
      { emoji: '⛄', label: 'Snowman' },
      { emoji: '🐑', label: 'Sheep' },
      { emoji: '☁️', label: 'Cloud' },
      { emoji: '🐻‍❄️', label: 'Polar Bear' },
    ],
  },
  {
    id: 'tc-9',
    colorName: 'BROWN',
    colorHex: '#92400E',
    prompt: 'Can you find something BROWN?',
    items: [
      { emoji: '🐻', label: 'Teddy Bear' },
      { emoji: '🦌', label: 'Reindeer' },
      { emoji: '🍪', label: 'Cookie' },
      { emoji: '🐶', label: 'Puppy' },
    ],
  },
  {
    id: 'tc-10',
    colorName: 'GOLD',
    colorHex: '#F5C542',
    prompt: 'Can you find something shiny GOLD?',
    items: [
      { emoji: '👑', label: 'Crown' },
      { emoji: '🔔', label: 'Jingle Bell' },
      { emoji: '🏆', label: 'Trophy' },
      { emoji: '✨', label: 'Sparkles' },
    ],
  },
];

// ============================================================================
// AGE 5–7: JUNIOR I SPY (12 visual puzzles, 24–30 emojis each, 3–7 targets)
// ============================================================================
export const JUNIOR_ISPY: JuniorISpyItem[] = [
  {
    id: 'jis-1',
    title: 'Find All the Santas!',
    targetEmoji: '🎅',
    targetName: 'Santas',
    grid: [
      '🎄', '🎅', '🎁', '❄️', '⛄', '🔔',
      '⭐', '🍪', '🎅', '🦌', '🎄', '🎁',
      '❄️', '🧦', '🔔', '🎅', '⭐', '⛄',
      '🎁', '🦌', '🎅', '🍪', '🎄', '❄️',
    ],
    correctCount: 4,
  },
  {
    id: 'jis-2',
    title: 'Count the Snowmen!',
    targetEmoji: '⛄',
    targetName: 'Snowmen',
    grid: [
      '❄️', '⛄', '🎄', '🎁', '⭐', '🦌',
      '⛄', '🔔', '🍪', '❄️', '⛄', '🧦',
      '🎄', '⭐', '⛄', '🎁', '❄️', '🔔',
      '🦌', '🍪', '🎄', '⛄', '🧦', '⭐',
    ],
    correctCount: 5,
  },
  {
    id: 'jis-3',
    title: 'Spot the Reindeer!',
    targetEmoji: '🦌',
    targetName: 'Reindeer',
    grid: [
      '🎄', '🎁', '🦌', '❄️', '⭐', '🔔',
      '🍪', '🧦', '🎄', '⛄', '🎁', '🦌',
      '❄️', '⭐', '🔔', '🍪', '🎄', '🧦',
      '🦌', '⛄', '🎁', '❄️', '⭐', '🔔',
    ],
    correctCount: 3,
  },
  {
    id: 'jis-4',
    title: 'Find the Shiny Stars!',
    targetEmoji: '⭐',
    targetName: 'Stars',
    grid: [
      '⭐', '🎄', '❄️', '🎁', '⭐', '🔔',
      '⛄', '🍪', '⭐', '🦌', '🧦', '🎄',
      '❄️', '⭐', '🎁', '🔔', '⭐', '⛄',
      '🍪', '🦌', '🎄', '⭐', '❄️', '🎁',
    ],
    correctCount: 6,
  },
  {
    id: 'jis-5',
    title: 'Count the Gingerbread Cookies!',
    targetEmoji: '🍪',
    targetName: 'Cookies',
    grid: [
      '🥛', '🍪', '🎄', '🎁', '❄️', '🔔',
      '🍪', '⭐', '⛄', '🍪', '🧦', '🥛',
      '🎁', '❄️', '🍪', '🎄', '🔔', '⭐',
      '⛄', '🧦', '🥛', '🍪', '🎁', '🍪',
    ],
    correctCount: 6,
  },
  {
    id: 'jis-6',
    title: 'Find the Wrapped Presents!',
    targetEmoji: '🎁',
    targetName: 'Presents',
    grid: [
      '🎄', '🎁', '⭐', '❄️', '🎁', '🔔',
      '⛄', '🦌', '🎄', '🎁', '🍪', '🧦',
      '❄️', '🎁', '⭐', '🔔', '🎁', '⛄',
      '🦌', '🎄', '🎁', '🍪', '🎁', '🧦',
    ],
    correctCount: 7,
  },
  {
    id: 'jis-7',
    title: 'Spot the Cute Puppies!',
    targetEmoji: '🐶',
    targetName: 'Puppies',
    grid: [
      '🐱', '🐶', '🐰', '🐻', '🦊', '🐼',
      '🐸', '🐶', '🦁', '🐱', '🐰', '🐻',
      '🦊', '🐼', '🐶', '🐸', '🦁', '🐱',
      '🐶', '🐰', '🐻', '🦊', '🐼', '🐶',
    ],
    correctCount: 5,
  },
  {
    id: 'jis-8',
    title: 'Count the Dinosaurs!',
    targetEmoji: '🦖',
    targetName: 'Dinosaurs',
    grid: [
      '🌴', '🦖', '🌋', '🥚', '🦕', '🌿',
      '🌋', '🥚', '🦖', '🌴', '🌿', '🦕',
      '🦖', '🌴', '🌋', '🥚', '🦖', '🌿',
      '🦕', '🥚', '🌴', '🌋', '🌿', '🦕',
    ],
    correctCount: 4,
  },
  {
    id: 'jis-9',
    title: 'Find All the Rockets!',
    targetEmoji: '🚀',
    targetName: 'Rockets',
    grid: [
      '🌟', '🌙', '🚀', '🪐', '👽', '☄️',
      '🪐', '🚀', '🌟', '🌙', '☄️', '👽',
      '🌙', '👽', '🌟', '🚀', '🪐', '☄️',
      '🚀', '🌟', '🪐', '🌙', '🚀', '👽',
    ],
    correctCount: 5,
  },
  {
    id: 'jis-10',
    title: 'Spot the Delicious Pizzas!',
    targetEmoji: '🍕',
    targetName: 'Pizzas',
    grid: [
      '🍔', '🍟', '🍕', '🌮', '🍩', '🍦',
      '🍕', '🍩', '🍔', '🍟', '🌮', '🍕',
      '🍦', '🍔', '🍕', '🍟', '🍩', '🌮',
      '🍕', '🍦', '🍔', '🍕', '🍟', '🍩',
    ],
    correctCount: 6,
  },
  {
    id: 'jis-11',
    title: 'Count the Jingle Bells!',
    targetEmoji: '🔔',
    targetName: 'Jingle Bells',
    grid: [
      '🎄', '❄️', '🔔', '🎁', '⭐', '🧦',
      '⛄', '🔔', '🎄', '❄️', '🎁', '⭐',
      '🧦', '⛄', '🎄', '🔔', '❄️', '🎁',
      '⭐', '🧦', '⛄', '🎄', '🔔', '❄️',
    ],
    correctCount: 4,
  },
  {
    id: 'jis-12',
    title: 'Find the Magical Unicorns!',
    targetEmoji: '🦄',
    targetName: 'Unicorns',
    grid: [
      '🌈', '✨', '🦄', '👑', '🦋', '🌸',
      '🦋', '🌸', '🌈', '✨', '🦄', '👑',
      '👑', '🌈', '🦋', '✨', '🌸', '🌈',
      '🦄', '🦋', '👑', '✨', '🌸', '🦋',
    ],
    correctCount: 3,
  },
];

// ============================================================================
// AGE 5–7: JUNIOR CHARADES (16 silly acting prompts)
// ============================================================================
export const JUNIOR_CHARADES: JuniorCharadesItem[] = [
  {
    id: 'jc-1',
    prompt: 'A Penguin Waddling on Ice',
    emoji: '🐧',
    hint: 'Put arms at your sides and waddle left and right!',
  },
  {
    id: 'jc-2',
    prompt: 'A T-Rex Trying to Clap',
    emoji: '🦖',
    hint: 'Tuck your elbows in for tiny dinosaur arms and stomp!',
  },
  {
    id: 'jc-3',
    prompt: 'A Kangaroo Hopping',
    emoji: '🦘',
    hint: 'Big bouncy jumps with paws in front!',
  },
  {
    id: 'jc-4',
    prompt: 'Santa Carrying a Heavy Toy Bag',
    emoji: '🎅',
    hint: 'Sling a giant invisible sack over your shoulder and pat your belly!',
  },
  {
    id: 'jc-5',
    prompt: 'Building a Giant Snowman',
    emoji: '⛄',
    hint: 'Roll big snowballs and stack them high!',
  },
  {
    id: 'jc-6',
    prompt: 'A Frog Catching a Fly',
    emoji: '🐸',
    hint: 'Squat low, hop, and stick out your tongue!',
  },
  {
    id: 'jc-7',
    prompt: 'An Elephant Spraying Water',
    emoji: '🐘',
    hint: 'Swing one arm like a long trunk!',
  },
  {
    id: 'jc-8',
    prompt: 'A Monkey Eating a Banana',
    emoji: '🐒',
    hint: 'Peel it, chomp it, and scratch your head!',
  },
  {
    id: 'jc-9',
    prompt: 'A Robot Whose Battery Runs Out',
    emoji: '🤖',
    hint: 'Stiff beep-boop steps... then slow way down!',
  },
  {
    id: 'jc-10',
    prompt: 'Flying Like a Superhero',
    emoji: '🦸',
    hint: 'Put hands on hips, then zoom across the room!',
  },
  {
    id: 'jc-11',
    prompt: 'Eating Ice Cream That Falls Off the Cone',
    emoji: '🍦',
    hint: 'Lick, lick... OH NO, look down at the floor!',
  },
  {
    id: 'jc-12',
    prompt: 'A Reindeer Flying Through the Sky',
    emoji: '🦌',
    hint: 'Put hands on head like antlers and gallop!',
  },
  {
    id: 'jc-13',
    prompt: 'A Sleepy Bear Waking Up',
    emoji: '🐻',
    hint: 'Big yawn, big stretch, rub your eyes!',
  },
  {
    id: 'jc-14',
    prompt: 'Swimming Like a Shark',
    emoji: '🦈',
    hint: 'Put a fin on your head and swim around!',
  },
  {
    id: 'jc-15',
    prompt: 'Opening the Best Present Ever',
    emoji: '🎁',
    hint: 'Rip off the paper, gasp, and jump for joy!',
  },
  {
    id: 'jc-16',
    prompt: 'A Chicken Laying an Egg',
    emoji: '🐔',
    hint: 'Flap your wings and strut around!',
  },
];

// ============================================================================
// AGE 5–7: JUNIOR RIDDLES (18 playful Christmas, animal & Disney/Pixar riddles)
// ============================================================================
export const JUNIOR_RIDDLES: JuniorRiddleItem[] = [
  {
    id: 'jr-1',
    riddle: 'I have a bright red nose and I help pull Santa’s sleigh on a foggy night. Who am I?',
    answer: 'Rudolph the Red-Nosed Reindeer!',
    emoji: '🦌',
    hint: 'He is the most famous reindeer of all!',
  },
  {
    id: 'jr-2',
    riddle: 'I am made of snow, I wear a scarf, and my nose is a crunchy orange carrot. What am I?',
    answer: 'A Snowman!',
    emoji: '⛄',
    hint: 'You build me outside in winter!',
  },
  {
    id: 'jr-3',
    riddle: 'I am a silly snowman from Frozen who loves warm hugs and dreams about summer. Who am I?',
    answer: 'Olaf!',
    emoji: '❄️',
    hint: 'Elsa and Anna built him!',
  },
  {
    id: 'jr-4',
    riddle: 'I am striped red and white, shaped like the letter J, and taste like peppermint. What am I?',
    answer: 'A Candy Cane!',
    emoji: '🍬',
    hint: 'You can hang me on a Christmas tree and eat me!',
  },
  {
    id: 'jr-5',
    riddle: 'I wear a red suit, have a big white beard, and slide down chimneys on Christmas Eve. Who am I?',
    answer: 'Santa Claus!',
    emoji: '🎅',
    hint: 'He says Ho, Ho, Ho!',
  },
  {
    id: 'jr-6',
    riddle: 'I am a giant green guy who tried to steal Christmas from Whoville until his heart grew big. Who am I?',
    answer: 'The Grinch!',
    emoji: '💚',
    hint: 'He has a sweet dog named Max!',
  },
  {
    id: 'jr-7',
    riddle: 'I am a cowboy toy who says "There’s a snake in my boot!" and my best friend is Buzz Lightyear. Who am I?',
    answer: 'Woody (from Toy Story)!',
    emoji: '🤠',
    hint: 'Andy wrote his name on the bottom of my boot!',
  },
  {
    id: 'jr-8',
    riddle: 'I have a super long neck so I can munch leaves from the tallest trees. What animal am I?',
    answer: 'A Giraffe!',
    emoji: '🦒',
    hint: 'I am yellow with brown spots!',
  },
  {
    id: 'jr-9',
    riddle: 'I am a little clownfish who got lost in the ocean while my dad Marlin and Dory looked for me. Who am I?',
    answer: 'Nemo!',
    emoji: '🐠',
    hint: 'The movie is called Finding ___!',
  },
  {
    id: 'jr-10',
    riddle: 'I hang by the fireplace on Christmas Eve and wake up stuffed with treats and small toys. What am I?',
    answer: 'A Christmas Stocking!',
    emoji: '🧦',
    hint: 'I look like a giant cozy sock!',
  },
  {
    id: 'jr-11',
    riddle: 'I have eight wiggly arms, live in the ocean, and can squirt ink if I get scared. What am I?',
    answer: 'An Octopus!',
    emoji: '🐙',
    hint: 'Count to 8 for my tentacles!',
  },
  {
    id: 'jr-12',
    riddle: 'I am a fast red race car who says "Ka-chow!" in Pixar’s Cars. Who am I?',
    answer: 'Lightning McQueen!',
    emoji: '🏎️',
    hint: 'My number is 95 and my best friend is Mater!',
  },
  {
    id: 'jr-13',
    riddle: 'I fall from the sky in winter, I am super cold, and every single one of me has 6 points. What am I?',
    answer: 'A Snowflake!',
    emoji: '❄️',
    hint: 'Try catching me on your tongue!',
  },
  {
    id: 'jr-14',
    riddle: 'I am a yellow bear who wears a red shirt and LOVES eating pots of honey. Who am I?',
    answer: 'Winnie the Pooh!',
    emoji: '🍯',
    hint: 'My friends are Piglet, Tigger, and Eeyore!',
  },
  {
    id: 'jr-15',
    riddle: 'I am a black-and-white bird who wears a tuxedo and slides on my belly in the snow, but I cannot fly. What am I?',
    answer: 'A Penguin!',
    emoji: '🐧',
    hint: 'I love swimming in icy water!',
  },
  {
    id: 'jr-16',
    riddle: 'I am a spicy cookie shaped like a little person, with icing buttons and gumdrops. What am I?',
    answer: 'A Gingerbread Man!',
    emoji: '🍪',
    hint: 'Run, run, as fast as you can!',
  },
  {
    id: 'jr-17',
    riddle: 'I am a blue alien from Hawaii who calls Lilo my "ohana." Who am I?',
    answer: 'Stitch!',
    emoji: '💙',
    hint: 'Ohana means family!',
  },
  {
    id: 'jr-18',
    riddle: 'I shine brightly at the very top of the Christmas tree and twinkle in the night sky. What am I?',
    answer: 'A Star!',
    emoji: '⭐',
    hint: 'Twinkle, twinkle!',
  },
];

// ============================================================================
// AGE 12–14: TEEN TRIVIA (24 pop-culture, gaming, Marvel/Star Wars, music & holiday)
// ============================================================================
export const TEEN_TRIVIA: TeenTriviaItem[] = [
  {
    id: 'ttq-1',
    question: 'In Minecraft, what material do you need to mine Obsidian blocks?',
    options: ['Iron Pickaxe', 'Gold Pickaxe', 'Diamond or Netherite Pickaxe', 'Stone Pickaxe'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Obsidian takes 9.4 seconds to break with an unenchanted Diamond Pickaxe and is used to build Nether portals!',
  },
  {
    id: 'ttq-2',
    question: 'In the Marvel Cinematic Universe, what metal is Captain America’s shield made of?',
    options: ['Adamantium', 'Vibranium', 'Titanium', 'Uru'],
    correctIndex: 1,
    category: 'Marvel',
    funFact: 'Vibranium comes from Wakanda and absorbs almost all kinetic energy on impact.',
  },
  {
    id: 'ttq-3',
    question: 'What is the name of the fictional town in Stranger Things?',
    options: ['Derry', 'Hawkins', 'Riverdale', 'Mystic Falls'],
    correctIndex: 1,
    category: 'TV & Streaming',
    funFact: 'Hawkins, Indiana is home to Eleven, Mike, Dustin, Lucas, Will, and the Upside Down.',
  },
  {
    id: 'ttq-4',
    question: 'Which video game holds the record as the best-selling video game of all time (300+ million copies)?',
    options: ['Fortnite', 'Grand Theft Auto V', 'Minecraft', 'Mario Kart 8'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Minecraft crossed 300 million copies sold worldwide across every platform.',
  },
  {
    id: 'ttq-5',
    question: 'In Star Wars: The Mandalorian, what is "Baby Yoda’s" real name?',
    options: ['Gorgu', 'Grogu', 'Mando', 'Yaddle'],
    correctIndex: 1,
    category: 'Star Wars',
    funFact: 'Ahsoka Tano revealed Grogu’s name in Season 2—he’s actually 50 years old!',
  },
  {
    id: 'ttq-6',
    question: 'Which pop star’s record-breaking 2023–2024 stadium tour was called "The Eras Tour"?',
    options: ['Olivia Rodrigo', 'Billie Eilish', 'Taylor Swift', 'Dua Lipa'],
    correctIndex: 2,
    category: 'Music',
    funFact: 'The Eras Tour became the first concert tour in history to gross over $1 billion.',
  },
  {
    id: 'ttq-7',
    question: 'In Spider-Man: Into the Spider-Verse, what is the name of the Brooklyn teen who becomes Spider-Man?',
    options: ['Peter Parker', 'Miles Morales', 'Miguel O’Hara', 'Ned Leeds'],
    correctIndex: 1,
    category: 'Movies',
    funFact: 'Miles Morales also has unique abilities Peter Parker doesn’t have: invisibility and bio-electric venom blasts!',
  },
  {
    id: 'ttq-8',
    question: 'In Pokémon, what number is Pikachu in the National Pokédex?',
    options: ['#001', '#010', '#025', '#150'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Bulbasaur is #001, Pikachu is #025, and Mewtwo is #150!',
  },
  {
    id: 'ttq-9',
    question: 'In Home Alone, what is the name of the two burglars’ duo?',
    options: ['The Snow Bandits', 'The Wet Bandits', 'The Night Crawlers', 'The Chimney Gang'],
    correctIndex: 1,
    category: 'Holiday Movies',
    funFact: 'Marv leaves the sink running in every house they rob as their "calling card"!',
  },
  {
    id: 'ttq-10',
    question: 'In Fortnite, what is the name of the flying vehicle players jump out of at the start of Battle Royale?',
    options: ['Drop Ship', 'Battle Bus', 'Storm Glider', 'Sky Van'],
    correctIndex: 1,
    category: 'Gaming',
    funFact: 'And remember—always thank the Bus Driver before you jump!',
  },
  {
    id: 'ttq-11',
    question: 'Which Hogwarts house is Hermione Granger sorted into in Harry Potter?',
    options: ['Ravenclaw', 'Hufflepuff', 'Gryffindor', 'Slytherin'],
    correctIndex: 2,
    category: 'Movies & Books',
    funFact: 'The Sorting Hat actually considered Ravenclaw for nearly four minutes before choosing Gryffindor!',
  },
  {
    id: 'ttq-12',
    question: 'What is the name of Mario’s green dinosaur sidekick who can eat enemies with his long tongue?',
    options: ['Bowser', 'Toad', 'Yoshi', 'Koopa'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Yoshi debuted in Super Mario World on the SNES in 1990.',
  },
  {
    id: 'ttq-13',
    question: 'Which song by Mariah Carey became the first holiday song to pass 2 billion streams on Spotify?',
    options: ['Last Christmas', 'All I Want for Christmas Is You', 'Jingle Bell Rock', 'Snowman'],
    correctIndex: 1,
    category: 'Holiday Music',
    funFact: 'People joke every November 1st that Mariah Carey is "defrosting" for the holidays!',
  },
  {
    id: 'ttq-14',
    question: 'In Avengers: Endgame, how many Infinity Stones are needed to complete the Infinity Gauntlet?',
    options: ['4', '5', '6', '7'],
    correctIndex: 2,
    category: 'Marvel',
    funFact: 'Space, Mind, Reality, Power, Time, and Soul—six stones in total.',
  },
  {
    id: 'ttq-15',
    question: 'In Among Us, what is the name of the original spaceship map?',
    options: ['Polus', 'The Skeld', 'Mira HQ', 'The Airship'],
    correctIndex: 1,
    category: 'Gaming',
    funFact: 'Don’t get caught venting in Electrical on The Skeld!',
  },
  {
    id: 'ttq-16',
    question: 'Who is the youngest solo artist to sweep all four major Grammy categories in a single night (at age 18)?',
    options: ['Billie Eilish', 'Olivia Rodrigo', 'Justin Bieber', 'Lorde'],
    correctIndex: 0,
    category: 'Music',
    funFact: 'Billie Eilish and her brother Finneas recorded most of that album right in their childhood bedroom!',
  },
  {
    id: 'ttq-17',
    question: 'In Roblox, what is the virtual currency called?',
    options: ['V-Bucks', 'Robux', 'Minecoins', 'Stars'],
    correctIndex: 1,
    category: 'Gaming',
    funFact: 'Roblox launched back in 2006 and hosts millions of player-created experiences.',
  },
  {
    id: 'ttq-18',
    question: 'In Star Wars, what color is Mace Windu’s lightsaber?',
    options: ['Blue', 'Green', 'Purple', 'Yellow'],
    correctIndex: 2,
    category: 'Star Wars',
    funFact: 'Samuel L. Jackson personally asked George Lucas for a purple lightsaber so he could spot himself in big battle scenes!',
  },
  {
    id: 'ttq-19',
    question: 'Which NBA superstar is nicknamed "King James" and became the NBA’s all-time leading scorer?',
    options: ['Stephen Curry', 'LeBron James', 'Kevin Durant', 'Giannis Antetokounmpo'],
    correctIndex: 1,
    category: 'Sports',
    funFact: 'LeBron James passed Kareem Abdul-Jabbar’s 38-year-old scoring record in 2023 and later crossed 40,000 points!',
  },
  {
    id: 'ttq-20',
    question: 'In Elf, what unusual sweet sauce does Buddy put on his spaghetti?',
    options: ['Chocolate fudge', 'Maple syrup', 'Caramel sauce', 'Honey mustard'],
    correctIndex: 1,
    category: 'Holiday Movies',
    funFact: 'He also adds mini marshmallows, Pop-Tarts, and M&Ms on top!',
  },
  {
    id: 'ttq-21',
    question: 'Which animated Pixar movie features emotions named Joy, Sadness, Anger, Fear, Disgust, and Anxiety?',
    options: ['Soul', 'Inside Out 2', 'Elemental', 'Turning Red'],
    correctIndex: 1,
    category: 'Movies',
    funFact: 'Inside Out 2 became the highest-grossing animated film of its time in 2024!',
  },
  {
    id: 'ttq-22',
    question: 'In The Legend of Zelda series, what is the name of the green-tunic hero you actually play as?',
    options: ['Zelda', 'Ganon', 'Link', 'Epona'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Zelda is the princess—Link is the hero with the Master Sword!',
  },
  {
    id: 'ttq-23',
    question: 'Which planet in our solar system has the most known moons (over 140)?',
    options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'],
    correctIndex: 1,
    category: 'Science',
    funFact: 'Saturn and Jupiter trade the moon-count lead whenever astronomers discover new tiny moons, with Saturn currently ahead!',
  },
  {
    id: 'ttq-24',
    question: 'What is the name of the iconic green monster in Minecraft that silently sneaks up and explodes?',
    options: ['Enderman', 'Skeleton', 'Creeper', 'Blaze'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'The Creeper was actually created by accident when Notch messed up the dimensions while trying to code a pig!',
  },
];

// ============================================================================
// AGE 12–14: TEEN WOULD YOU RATHER (16 hilarious holiday & teen debates)
// ============================================================================
export const TEEN_WOULD_YOU_RATHER: TeenWouldYouRatherItem[] = [
  {
    id: 'twyr-1',
    optionA: 'Have unlimited free Wi-Fi anywhere on Earth forever',
    optionB: 'Never have to charge your phone or console battery again',
    emojiA: '📶',
    emojiB: '🔋',
    category: 'Tech',
  },
  {
    id: 'twyr-2',
    optionA: 'Live in the Minecraft world for a week',
    optionB: 'Live in the Star Wars galaxy for a week',
    emojiA: '⛏️',
    emojiB: '🚀',
    category: 'Sci-Fi & Gaming',
  },
  {
    id: 'twyr-3',
    optionA: 'Only be able to whisper for the entire holiday break',
    optionB: 'Have to sing every sentence like a Broadway musical',
    emojiA: '🤫',
    emojiB: '🎤',
    category: 'Holiday Chaos',
  },
  {
    id: 'twyr-4',
    optionA: 'Get $1,000 in cash on Christmas morning',
    optionB: 'Get 10 mystery gift boxes that could each be worth $0 or $500',
    emojiA: '💵',
    emojiB: '🎁',
    category: 'Christmas',
  },
  {
    id: 'twyr-5',
    optionA: 'Have Iron Man’s suit for one day',
    optionB: 'Have Spider-Man’s web-shooters and powers for one week',
    emojiA: '🤖',
    emojiB: '🕷️',
    category: 'Superheroes',
  },
  {
    id: 'twyr-6',
    optionA: 'Eat Buddy the Elf’s maple-syrup spaghetti for dinner',
    optionB: 'Wear a light-up jingling elf costume to school for a week',
    emojiA: '🍝',
    emojiB: '🧝',
    category: 'Christmas',
  },
  {
    id: 'twyr-7',
    optionA: 'Have 20 snow days in a row in winter',
    optionB: 'Add 3 extra weeks to summer vacation',
    emojiA: '❄️',
    emojiB: '☀️',
    category: 'School',
  },
  {
    id: 'twyr-8',
    optionA: 'Be able to teleport anywhere instantly',
    optionB: 'Be able to pause time for 10 minutes once a day',
    emojiA: '⚡',
    emojiB: '⏱️',
    category: 'Superpowers',
  },
  {
    id: 'twyr-9',
    optionA: 'Have Santa’s flying sleigh as your personal ride',
    optionB: 'Have the Back to the Future time-traveling DeLorean',
    emojiA: '🛷',
    emojiB: '🚗',
    category: 'Rides',
  },
  {
    id: 'twyr-10',
    optionA: 'Only listen to Christmas music all year round',
    optionB: 'Never be allowed to eat chocolate again',
    emojiA: '🔔',
    emojiB: '🍫',
    category: 'Tough Choice',
  },
  {
    id: 'twyr-11',
    optionA: 'Be the best video game player in the world',
    optionB: 'Be a famous movie actor in a blockbuster franchise',
    emojiA: '🎮',
    emojiB: '🎬',
    category: 'Fame',
  },
  {
    id: 'twyr-12',
    optionA: 'Speak every human language fluently',
    optionB: 'Be able to talk to and understand all animals',
    emojiA: '🌍',
    emojiB: '🐶',
    category: 'Superpowers',
  },
  {
    id: 'twyr-13',
    optionA: 'Win a giant snowball fight against the whole family',
    optionB: 'Win an undefeated Mario Kart tournament tonight',
    emojiA: '☃️',
    emojiB: '🏆',
    category: 'Game Night',
  },
  {
    id: 'twyr-14',
    optionA: 'Have a private movie theater in your basement',
    optionB: 'Have an indoor roller coaster in your backyard',
    emojiA: '🍿',
    emojiB: '🎢',
    category: 'Dream House',
  },
  {
    id: 'twyr-15',
    optionA: 'Always know when someone is lying',
    optionB: 'Always win any rock-paper-scissors or coin flip',
    emojiA: '🕵️',
    emojiB: '🪙',
    category: 'Skills',
  },
  {
    id: 'twyr-16',
    optionA: 'Explore the deepest part of the ocean in a submarine',
    optionB: 'Walk on the Moon in a NASA spacesuit',
    emojiA: '🌊',
    emojiB: '🌕',
    category: 'Adventure',
  },
];

// ============================================================================
// AGE 12–14: TEEN 5-SECOND RULE (16 fast-paced prompts)
// ============================================================================
export const TEEN_FIVE_SECOND: TeenFiveSecondItem[] = [
  {
    id: 'tfs-1',
    prompt: 'Name 3 video game consoles',
    category: 'Gaming',
    sampleAnswers: ['Nintendo Switch', 'PlayStation 5', 'Xbox Series X'],
  },
  {
    id: 'tfs-2',
    prompt: 'Name 3 Marvel superheroes',
    category: 'Marvel',
    sampleAnswers: ['Spider-Man', 'Iron Man', 'Thor'],
  },
  {
    id: 'tfs-3',
    prompt: 'Name 3 things in Minecraft',
    category: 'Gaming',
    sampleAnswers: ['Creeper', 'Diamond pickaxe', 'Nether portal'],
  },
  {
    id: 'tfs-4',
    prompt: 'Name 3 fast-food restaurants',
    category: 'Food',
    sampleAnswers: ['McDonald’s', 'Chick-fil-A', 'Taco Bell'],
  },
  {
    id: 'tfs-5',
    prompt: 'Name 3 apps on a smartphone',
    category: 'Tech',
    sampleAnswers: ['YouTube', 'Spotify', 'Messages'],
  },
  {
    id: 'tfs-6',
    prompt: 'Name 3 Star Wars planets or characters',
    category: 'Star Wars',
    sampleAnswers: ['Darth Vader', 'Tatooine', 'Grogu'],
  },
  {
    id: 'tfs-7',
    prompt: 'Name 3 things on your dream Christmas wish list',
    category: 'Christmas',
    sampleAnswers: ['New headphones', 'Gift card', 'Sneakers'],
  },
  {
    id: 'tfs-8',
    prompt: 'Name 3 popular sneakers or shoe brands',
    category: 'Style',
    sampleAnswers: ['Nike', 'Adidas', 'Vans'],
  },
  {
    id: 'tfs-9',
    prompt: 'Name 3 Pixar movies',
    category: 'Movies',
    sampleAnswers: ['Toy Story', 'Inside Out', 'The Incredibles'],
  },
  {
    id: 'tfs-10',
    prompt: 'Name 3 Pokémon',
    category: 'Gaming',
    sampleAnswers: ['Pikachu', 'Charizard', 'Eevee'],
  },
  {
    id: 'tfs-11',
    prompt: 'Name 3 excuses for not doing your homework',
    category: 'School Humor',
    sampleAnswers: ['Wi-Fi went out', 'Left it at home', 'My dog ate it'],
  },
  {
    id: 'tfs-12',
    prompt: 'Name 3 snacks you bring to a movie marathon',
    category: 'Food',
    sampleAnswers: ['Popcorn', 'Takis', 'Sour Patch Kids'],
  },
  {
    id: 'tfs-13',
    prompt: 'Name 3 winter Olympic sports',
    category: 'Sports',
    sampleAnswers: ['Snowboarding', 'Ice hockey', 'Figure skating'],
  },
  {
    id: 'tfs-14',
    prompt: 'Name 3 Christmas movies from the last 40 years',
    category: 'Christmas',
    sampleAnswers: ['Home Alone', 'Elf', 'The Polar Express'],
  },
  {
    id: 'tfs-15',
    prompt: 'Name 3 things you do on a snow day',
    category: 'Winter',
    sampleAnswers: ['Sleep in', 'Play video games', 'Go sledding'],
  },
  {
    id: 'tfs-16',
    prompt: 'Name 3 famous YouTubers, musicians, or athletes',
    category: 'Pop Culture',
    sampleAnswers: ['Taylor Swift', 'LeBron James', 'MrBeast'],
  },
];

// ============================================================================
// AGE 7 (LITTLE ELVES): DINO, HERO & GAMING QUIZ (12 cards)
// ============================================================================
export const LITTLE_QUIZ: LittleQuizItem[] = [
  {
    id: 'lq-1',
    question: 'In Minecraft, what green monster sneaks up and goes "Tsssss... BOOM!"?',
    emoji: '🟩',
    options: ['Zombie', 'Creeper', 'Enderman', 'Skeleton'],
    correctIndex: 1,
    category: 'Minecraft',
    funFact: 'Creepers were actually created by accident when the game maker messed up a pig model!',
  },
  {
    id: 'lq-2',
    question: 'Which dinosaur had tiny arms and huge teeth and was called the "Tyrant Lizard King"?',
    emoji: '🦖',
    options: ['Triceratops', 'Stegosaurus', 'T-Rex', 'Brachiosaurus'],
    correctIndex: 2,
    category: 'Dinosaurs',
    funFact: 'A T-Rex tooth could be as big as a banana!',
  },
  {
    id: 'lq-3',
    question: 'What color is Mario’s brother Luigi’s hat?',
    emoji: '🍄',
    options: ['Red', 'Blue', 'Green', 'Yellow'],
    correctIndex: 2,
    category: 'Gaming',
    funFact: 'Luigi can jump a little higher than Mario in lots of games!',
  },
  {
    id: 'lq-4',
    question: 'Which Pokémon is yellow, has red cheeks, and shoots lightning bolts?',
    emoji: '⚡',
    options: ['Charmander', 'Pikachu', 'Squirtle', 'Bulbasaur'],
    correctIndex: 1,
    category: 'Pokémon',
    funFact: 'Pikachu is Pokémon #025 in the Pokédex!',
  },
  {
    id: 'lq-5',
    question: 'What superhero climbs walls and shoots webs from his wrists?',
    emoji: '🕷️',
    options: ['Batman', 'Iron Man', 'Spider-Man', 'The Flash'],
    correctIndex: 2,
    category: 'Superheroes',
    funFact: 'Spider-Man’s real name is Peter Parker!',
  },
  {
    id: 'lq-6',
    question: 'Which planet in our solar system is famous for its giant glowing rings?',
    emoji: '🪐',
    options: ['Mars', 'Saturn', 'Mercury', 'Earth'],
    correctIndex: 1,
    category: 'Space',
    funFact: 'Saturn’s rings are made of billions of pieces of ice and rock!',
  },
  {
    id: 'lq-7',
    question: 'How many reindeer pull Santa’s sleigh when you include Rudolph?',
    emoji: '🦌',
    options: ['6', '8', '9', '12'],
    correctIndex: 2,
    category: 'Christmas',
    funFact: 'Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, Blitzen—and Rudolph makes 9!',
  },
  {
    id: 'lq-8',
    question: 'In Minecraft, what is the strongest regular ore you mine to make blue armor?',
    emoji: '💎',
    options: ['Coal', 'Iron', 'Gold', 'Diamond'],
    correctIndex: 3,
    category: 'Minecraft',
    funFact: 'Diamonds are found deep underground near the bottom of the world!',
  },
  {
    id: 'lq-9',
    question: 'What is the fastest land animal in the world?',
    emoji: '🐆',
    options: ['Lion', 'Cheetah', 'Horse', 'Ostrich'],
    correctIndex: 1,
    category: 'Animals',
    funFact: 'A cheetah can sprint as fast as a car on the highway—up to 70 mph!',
  },
  {
    id: 'lq-10',
    question: 'Which blue hedgehog runs at supersonic speed and collects golden rings?',
    emoji: '💨',
    options: ['Sonic', 'Kirby', 'Yoshi', 'Crash'],
    correctIndex: 0,
    category: 'Gaming',
    funFact: 'Sonic’s best friend Tails is a two-tailed fox who can fly like a helicopter!',
  },
  {
    id: 'lq-11',
    question: 'What big white bear lives in the snowy Arctic and loves to swim?',
    emoji: '🐻‍❄️',
    options: ['Grizzly Bear', 'Panda Bear', 'Polar Bear', 'Koala'],
    correctIndex: 2,
    category: 'Winter',
    funFact: 'Polar bears actually have black skin underneath their clear/white fur to stay warm!',
  },
  {
    id: 'lq-12',
    question: 'Which dinosaur had three sharp horns on its head and a big bony shield?',
    emoji: '🦕',
    options: ['Velociraptor', 'Triceratops', 'Pterodactyl', 'Ankylosaurus'],
    correctIndex: 1,
    category: 'Dinosaurs',
    funFact: '"Tri" means three—just like a tricycle has three wheels!',
  },
];

// ============================================================================
// AGE 7 (LITTLE ELVES): TRUE OR SILLY? (12 cards)
// ============================================================================
export const LITTLE_TRUE_FALSE: LittleTrueFalseItem[] = [
  {
    id: 'ltf-1',
    statement: 'An octopus has THREE hearts!',
    emoji: '🐙',
    isTrue: true,
    explanation: 'TRUE! Two hearts pump blood to its gills, and one pumps blood to the rest of its body!',
    category: 'Animals',
  },
  {
    id: 'ltf-2',
    statement: 'Bananas grow underground like potatoes.',
    emoji: '🍌',
    isTrue: false,
    explanation: 'SILLY (FALSE)! Bananas grow high up on giant tropical plants!',
    category: 'Food',
  },
  {
    id: 'ltf-3',
    statement: 'Sharks do not have a single bone in their bodies.',
    emoji: '🦈',
    isTrue: true,
    explanation: 'TRUE! Their skeletons are made of bendy cartilage—the same stuff inside your ears and nose!',
    category: 'Ocean',
  },
  {
    id: 'ltf-4',
    statement: 'Reindeer can actually fly without Santa’s magic.',
    emoji: '🦌',
    isTrue: false,
    explanation: 'SILLY (FALSE)! Real reindeer can’t fly—but they ARE awesome swimmers!',
    category: 'Christmas',
  },
  {
    id: 'ltf-5',
    statement: 'Astronauts grow a little bit taller while they are in space.',
    emoji: '🚀',
    isTrue: true,
    explanation: 'TRUE! Without Earth’s gravity squishing their spines, astronauts stretch out up to 2 inches!',
    category: 'Space',
  },
  {
    id: 'ltf-6',
    statement: 'Every snowflake that falls from the sky has 6 sides.',
    emoji: '❄️',
    isTrue: true,
    explanation: 'TRUE! Water crystals naturally freeze in a 6-sided hexagon shape!',
    category: 'Winter',
  },
  {
    id: 'ltf-7',
    statement: 'T-Rex dinosaurs used to eat cheeseburgers.',
    emoji: '🍔',
    isTrue: false,
    explanation: 'SILLY (FALSE)! Humans weren’t around for millions of years—no burger drive-thrus!',
    category: 'Dinosaurs',
  },
  {
    id: 'ltf-8',
    statement: 'A group of flamingos is called a "flamboyance".',
    emoji: '🦩',
    isTrue: true,
    explanation: 'TRUE! And flamingos are pink because of the shrimp and algae they eat!',
    category: 'Animals',
  },
  {
    id: 'ltf-9',
    statement: 'Penguins can jump higher than a house.',
    emoji: '🐧',
    isTrue: false,
    explanation: 'SILLY (FALSE)! Penguins can leap about 6 feet out of the water, not over a house!',
    category: 'Winter',
  },
  {
    id: 'ltf-10',
    statement: 'Honey never spoils—even 3,000-year-old honey is still safe to eat!',
    emoji: '🍯',
    isTrue: true,
    explanation: 'TRUE! Scientists found jars of honey in ancient Egyptian tombs that were still good!',
    category: 'Science',
  },
  {
    id: 'ltf-11',
    statement: 'A giraffe’s tongue is purple-black and as long as your arm!',
    emoji: '🦒',
    isTrue: true,
    explanation: 'TRUE! Its dark color works like built-in sunscreen while it grabs leaves!',
    category: 'Animals',
  },
  {
    id: 'ltf-12',
    statement: 'The moon is actually made out of cheddar cheese.',
    emoji: '🧀',
    isTrue: false,
    explanation: 'SILLY (FALSE)! The moon is made of gray rock and dust—no nachos up there!',
    category: 'Space',
  },
];

// ============================================================================
// AGE 7 (LITTLE ELVES): ODD ONE OUT (10 visual cards)
// ============================================================================
export const LITTLE_ODD_ONE_OUT: LittleOddOneOutItem[] = [
  {
    id: 'looo-1',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🐶', label: 'Dog' },
      { emoji: '🐱', label: 'Cat' },
      { emoji: '🚗', label: 'Car' },
      { emoji: '🐹', label: 'Hamster' },
    ],
    oddIndex: 2,
    reason: 'The Car is a vehicle—the other three are furry pets!',
  },
  {
    id: 'looo-2',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🍎', label: 'Apple' },
      { emoji: '🍌', label: 'Banana' },
      { emoji: '🍓', label: 'Strawberry' },
      { emoji: '⚽', label: 'Soccer Ball' },
    ],
    oddIndex: 3,
    reason: 'You can’t eat a Soccer Ball—the other three are fruits!',
  },
  {
    id: 'looo-3',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '⛄', label: 'Snowman' },
      { emoji: '❄️', label: 'Snowflake' },
      { emoji: '🏖️', label: 'Beach' },
      { emoji: '🛷', label: 'Sled' },
    ],
    oddIndex: 2,
    reason: 'The Beach is hot summer fun—the other three are winter/snow things!',
  },
  {
    id: 'looo-4',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🦈', label: 'Shark' },
      { emoji: '🦅', label: 'Eagle' },
      { emoji: '🐙', label: 'Octopus' },
      { emoji: '🐳', label: 'Whale' },
    ],
    oddIndex: 1,
    reason: 'The Eagle flies in the sky—the other three live in the ocean!',
  },
  {
    id: 'looo-5',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🎅', label: 'Santa' },
      { emoji: '🎃', label: 'Pumpkin' },
      { emoji: '🎄', label: 'Tree' },
      { emoji: '🎁', label: 'Present' },
    ],
    oddIndex: 1,
    reason: 'The Jack-o’-Lantern is for Halloween—the other three are Christmas!',
  },
  {
    id: 'looo-6',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🚀', label: 'Rocket' },
      { emoji: '✈️', label: 'Airplane' },
      { emoji: '🚁', label: 'Helicopter' },
      { emoji: '🚢', label: 'Ship' },
    ],
    oddIndex: 3,
    reason: 'The Ship sails on water—the other three fly in the air or space!',
  },
  {
    id: 'looo-7',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🎸', label: 'Guitar' },
      { emoji: '🥁', label: 'Drum' },
      { emoji: '🎺', label: 'Trumpet' },
      { emoji: '🔨', label: 'Hammer' },
    ],
    oddIndex: 3,
    reason: 'A Hammer is a tool—the other three are musical instruments!',
  },
  {
    id: 'looo-8',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🦖', label: 'T-Rex' },
      { emoji: '🦕', label: 'Brontosaurus' },
      { emoji: '🐉', label: 'Dragon' },
      { emoji: '🐢', label: 'Turtle' },
    ],
    oddIndex: 2,
    reason: 'Dragons are mythical/make-believe—the other three are real (or lived on Earth)!',
  },
  {
    id: 'looo-9',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '🏀', label: 'Basketball' },
      { emoji: '🏈', label: 'Football' },
      { emoji: '⚾', label: 'Baseball' },
      { emoji: '🎮', label: 'Controller' },
    ],
    oddIndex: 3,
    reason: 'The Controller is for video games—the other three are sports balls!',
  },
  {
    id: 'looo-10',
    prompt: 'Which ONE does NOT belong?',
    items: [
      { emoji: '☀️', label: 'Sun' },
      { emoji: '🌙', label: 'Moon' },
      { emoji: '⭐', label: 'Star' },
      { emoji: '🍕', label: 'Pizza' },
    ],
    oddIndex: 3,
    reason: 'Pizza is dinner—the other three shine up in the sky!',
  },
];

// ============================================================================
// AGE 14 (TEEN CHALLENGE): HIGHER OR LOWER (12 stat showdowns)
// ============================================================================
export const TEEN_HIGHER_LOWER: TeenHigherLowerItem[] = [
  {
    id: 'thl-1',
    category: 'Gaming Sales',
    prompt: 'Total copies sold worldwide',
    anchorLabel: 'Grand Theft Auto V',
    anchorValue: '205 Million',
    challengerLabel: 'Minecraft',
    challengerValue: '300 Million',
    answer: 'higher',
    funFact: 'Minecraft is the #1 best-selling video game of all time by a huge margin!',
  },
  {
    id: 'thl-2',
    category: 'Sports',
    prompt: 'Career NBA regular-season points',
    anchorLabel: 'Michael Jordan',
    anchorValue: '32,292 pts',
    challengerLabel: 'LeBron James',
    challengerValue: '40,000+ pts',
    answer: 'higher',
    funFact: 'LeBron became the first player in NBA history to pass 40,000 career points!',
  },
  {
    id: 'thl-3',
    category: 'Movies',
    prompt: 'Worldwide Box Office Earnings',
    anchorLabel: 'Avengers: Endgame',
    anchorValue: '$2.79 Billion',
    challengerLabel: 'Avatar (2009)',
    challengerValue: '$2.92 Billion',
    answer: 'higher',
    funFact: 'Avatar reclaimed the #1 spot worldwide after its re-releases!',
  },
  {
    id: 'thl-4',
    category: 'Gaming',
    prompt: 'Year the game originally launched',
    anchorLabel: 'Fortnite Battle Royale',
    anchorValue: '2017',
    challengerLabel: 'Roblox',
    challengerValue: '2006',
    answer: 'lower',
    funFact: 'Roblox actually launched way back in 2006—11 years before Fortnite!',
  },
  {
    id: 'thl-5',
    category: 'Space',
    prompt: 'Number of known moons orbiting the planet',
    anchorLabel: 'Jupiter',
    anchorValue: '95 Moons',
    challengerLabel: 'Saturn',
    challengerValue: '146 Moons',
    answer: 'higher',
    funFact: 'Saturn recently passed Jupiter with 146 confirmed moons!',
  },
  {
    id: 'thl-6',
    category: 'Sports',
    prompt: 'Top speed ever recorded (mph)',
    anchorLabel: 'Fastest MLB Pitch (Aroldis Chapman)',
    anchorValue: '105.8 mph',
    challengerLabel: 'Fastest NHL Slapshot (Zdeno Chára)',
    challengerValue: '108.8 mph',
    answer: 'higher',
    funFact: 'An NHL slapshot can fly slightly faster than the fastest baseball pitch!',
  },
  {
    id: 'thl-7',
    category: 'Tech & Social',
    prompt: 'Year it first launched',
    anchorLabel: 'YouTube',
    anchorValue: '2005',
    challengerLabel: 'iPhone (1st Gen)',
    challengerValue: '2007',
    answer: 'higher',
    funFact: 'YouTube is actually two years older than the original iPhone!',
  },
  {
    id: 'thl-8',
    category: 'Gaming Consoles',
    prompt: 'Lifetime consoles sold worldwide',
    anchorLabel: 'PlayStation 2',
    anchorValue: '160 Million',
    challengerLabel: 'Nintendo Switch',
    challengerValue: '146 Million',
    answer: 'lower',
    funFact: 'The PS2 still holds the all-time console sales crown, though Switch is super close!',
  },
  {
    id: 'thl-9',
    category: 'Christmas Movies',
    prompt: 'Worldwide Box Office Earnings',
    anchorLabel: 'Home Alone (1990)',
    anchorValue: '$476 Million',
    challengerLabel: 'Elf (2003)',
    challengerValue: '$228 Million',
    answer: 'lower',
    funFact: 'Home Alone was a massive box office juggernaut and held the comedy record for years!',
  },
  {
    id: 'thl-10',
    category: 'World Records',
    prompt: 'Height in feet',
    anchorLabel: 'Empire State Building (to tip)',
    anchorValue: '1,454 ft',
    challengerLabel: 'Burj Khalifa (Dubai)',
    challengerValue: '2,717 ft',
    answer: 'higher',
    funFact: 'The Burj Khalifa is almost twice as tall as the Empire State Building!',
  },
  {
    id: 'thl-11',
    category: 'NFL',
    prompt: 'Super Bowl rings won as a player',
    anchorLabel: 'Patrick Mahomes',
    anchorValue: '3 Rings',
    challengerLabel: 'Tom Brady',
    challengerValue: '7 Rings',
    answer: 'higher',
    funFact: 'Tom Brady won more Super Bowls by himself than any single NFL franchise!',
  },
  {
    id: 'thl-12',
    category: 'Gaming',
    prompt: 'Original Pokémon in Generation 1',
    anchorLabel: 'Gen 1 Pokédex (Red/Blue)',
    anchorValue: '151 Pokémon',
    challengerLabel: 'Total Pokémon Today',
    challengerValue: '1,025 Pokémon',
    answer: 'higher',
    funFact: 'There are now over 1,000 different Pokémon species across 9 generations!',
  },
];

// ============================================================================
// AGE 14 (TEEN CHALLENGE): EMOJI MOVIE & GAME DECODE (12 cards)
// ============================================================================
export const TEEN_EMOJI_DECODE: TeenEmojiDecodeItem[] = [
  {
    id: 'ted-1',
    emojis: '⛏️💎🟩🧟‍♂️',
    category: 'Video Game',
    hint: 'Best-selling sandbox survival game',
    answer: 'Minecraft',
  },
  {
    id: 'ted-2',
    emojis: '🕷️👦🕸️🗽',
    category: 'Movie / Superhero',
    hint: 'Friendly neighborhood Marvel hero',
    answer: 'Spider-Man',
  },
  {
    id: 'ted-3',
    emojis: '🚌🪂🔫🏝️🏆',
    category: 'Video Game',
    hint: '100 players drop from a flying bus',
    answer: 'Fortnite',
  },
  {
    id: 'ted-4',
    emojis: '🏠👦😱🎄🪤',
    category: 'Christmas Movie',
    hint: 'Kevin defends his house from the Wet Bandits',
    answer: 'Home Alone',
  },
  {
    id: 'ted-5',
    emojis: '🏎️🍌🍄⭐🏆',
    category: 'Video Game',
    hint: 'Watch out for the Blue Shell!',
    answer: 'Mario Kart',
  },
  {
    id: 'ted-6',
    emojis: '🦖🚁🧬🏝️',
    category: 'Movie',
    hint: 'Dinosaurs brought back to life on an island',
    answer: 'Jurassic Park',
  },
  {
    id: 'ted-7',
    emojis: '🚀👨‍🚀🔪❓',
    category: 'Video Game',
    hint: 'Find the Impostor before they sabotage the ship',
    answer: 'Among Us',
  },
  {
    id: 'ted-8',
    emojis: '🌌⚔️🤖👑',
    category: 'Movie Franchise',
    hint: 'A long time ago in a galaxy far, far away...',
    answer: 'Star Wars',
  },
  {
    id: 'ted-9',
    emojis: '🚗💨💰🌴🚓',
    category: 'Video Game',
    hint: 'Open-world crime series set in Los Santos / Vice City',
    answer: 'Grand Theft Auto (GTA)',
  },
  {
    id: 'ted-10',
    emojis: '🚂❄️🔔🎅☕',
    category: 'Christmas Movie',
    hint: 'Magical midnight train to the North Pole',
    answer: 'The Polar Express',
  },
  {
    id: 'ted-11',
    emojis: '⚡👓🦉🪄🏰',
    category: 'Movie / Book',
    hint: 'The Boy Who Lived at Hogwarts',
    answer: 'Harry Potter',
  },
  {
    id: 'ted-12',
    emojis: '⚽🚗🚀🥅🔥',
    category: 'Video Game',
    hint: 'Soccer played with boost-powered cars',
    answer: 'Rocket League',
  },
];

// ============================================================================
// AGE 14 (TEEN CHALLENGE): FACT OR CAP? (12 cards)
// ============================================================================
export const TEEN_FACT_OR_CAP: TeenFactOrCapItem[] = [
  {
    id: 'tfc-1',
    statement: 'Nintendo was founded in 1889—more than 135 years ago—as a playing card company.',
    isFact: true,
    explanation: 'FACT! Nintendo made handmade Japanese Hanafuda playing cards long before video games!',
    category: 'Gaming',
  },
  {
    id: 'tfc-2',
    statement: 'The first YouTube video ever uploaded was a 3-minute unboxing of an Xbox.',
    isFact: false,
    explanation: 'CAP! The first YouTube video was an 18-second clip called "Me at the zoo" in front of elephants.',
    category: 'Tech',
  },
  {
    id: 'tfc-3',
    statement: 'A day on Venus is longer than an entire year on Venus.',
    isFact: true,
    explanation: 'FACT! Venus spins so slowly that it takes 243 Earth days to rotate once, but only 225 days to orbit the Sun!',
    category: 'Space',
  },
  {
    id: 'tfc-4',
    statement: 'In Japan, eating KFC fried chicken is a huge, super popular Christmas Eve tradition.',
    isFact: true,
    explanation: 'FACT! Thanks to a 1974 ad campaign, millions of families pre-order Christmas KFC buckets weeks ahead!',
    category: 'Christmas',
  },
  {
    id: 'tfc-5',
    statement: 'Basketball was originally played with a soccer ball and wooden peach baskets.',
    isFact: true,
    explanation: 'FACT! In 1891 they didn’t even cut the bottom out of the baskets at first—someone had to climb a ladder after every score!',
    category: 'Sports',
  },
  {
    id: 'tfc-6',
    statement: 'The PlayStation 1 was originally designed by Apple before Sony bought it.',
    isFact: false,
    explanation: 'CAP! It started as a CD add-on project between Sony and Nintendo—when Nintendo backed out, Sony built the PlayStation itself!',
    category: 'Gaming',
  },
  {
    id: 'tfc-7',
    statement: 'Sharks have existed on Earth longer than trees have.',
    isFact: true,
    explanation: 'FACT! Sharks have been swimming for ~400 million years, while the first trees appeared ~350 million years ago!',
    category: 'Science',
  },
  {
    id: 'tfc-8',
    statement: 'The NFL football is actually made from real pigskin leather.',
    isFact: false,
    explanation: 'CAP! Even though it’s nicknamed "pigskin," modern NFL footballs are made from cowhide leather!',
    category: 'Sports',
  },
  {
    id: 'tfc-9',
    statement: 'There are more possible ways to shuffle a 52-card deck than there are atoms on Earth.',
    isFact: true,
    explanation: 'FACT! 52! is roughly 8 × 10⁶⁷—almost every time you shuffle well, that exact order has never existed in history!',
    category: 'Math & Mind-Blown',
  },
  {
    id: 'tfc-10',
    statement: 'MrBeast’s real first name is Kyle.',
    isFact: false,
    explanation: 'CAP! MrBeast’s real name is Jimmy Donaldson!',
    category: 'YouTube',
  },
  {
    id: 'tfc-11',
    statement: 'The Statue of Liberty was originally shiny copper-brown, not green.',
    isFact: true,
    explanation: 'FACT! It took about 20–30 years of ocean air oxidizing the copper to turn it green!',
    category: 'History',
  },
  {
    id: 'tfc-12',
    statement: 'Minecraft’s world is roughly the size of Rhode Island.',
    isFact: false,
    explanation: 'CAP! A full Minecraft map is ~60 million × 60 million blocks—over 7 times the surface area of Earth!',
    category: 'Gaming',
  },
];
