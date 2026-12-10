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
