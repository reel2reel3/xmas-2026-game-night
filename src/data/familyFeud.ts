import type {
  FastMoneyQuestion,
  FastMoneySet,
  FeudAnswer,
  FeudRound,
  ItemDifficulty,
  ItemTheme,
} from '../types/game';

export type {
  FastMoneyQuestion,
  FastMoneySet,
  FeudAnswer,
  FeudRound,
  ItemDifficulty,
  ItemTheme,
};

export const FAMILY_FEUD_ROUNDS: FeudRound[] = [
  // === CHRISTMAS ROUNDS (5) ===
  {
    id: 'ff-xmas-1',
    question: 'Name a movie families watch every December.',
    theme: 'christmas',
    difficulty: 'easy',
    answers: [
      { text: 'Home Alone', points: 28 },
      { text: 'Elf', points: 24 },
      { text: "It's a Wonderful Life", points: 14 },
      { text: 'A Christmas Story', points: 12 },
      { text: 'National Lampoon’s Christmas Vacation', points: 9 },
      { text: 'How the Grinch Stole Christmas', points: 7 },
      { text: 'The Polar Express', points: 4 },
    ],
  },
  {
    id: 'ff-xmas-2',
    question: 'Name something people secretly regift.',
    theme: 'christmas',
    difficulty: 'easy',
    answers: [
      { text: 'Scented Candles', points: 29 },
      { text: 'Gift Cards', points: 21 },
      { text: 'Wine / Alcohol', points: 17 },
      { text: 'Lotion / Bath Sets', points: 13 },
      { text: 'Coffee Mugs', points: 9 },
      { text: 'Fruitcake / Candy', points: 6 },
      { text: 'Sweaters / Socks', points: 3 },
    ],
  },
  {
    id: 'ff-xmas-3',
    question: 'Name something that goes wrong on Christmas Eve.',
    theme: 'christmas',
    difficulty: 'medium',
    answers: [
      { text: 'Tangled or Broken Lights', points: 26 },
      { text: 'Burning Dinner / Baking', points: 21 },
      { text: 'Forgetting a Gift / Batteries', points: 19 },
      { text: 'Running Out of Wrapping Paper', points: 14 },
      { text: 'Bad Weather / Travel Delays', points: 11 },
      { text: 'Tree Falls Over', points: 7 },
    ],
  },
  {
    id: 'ff-xmas-4',
    question: 'Name a classic Christmas song everyone knows the words to.',
    theme: 'christmas',
    difficulty: 'easy',
    answers: [
      { text: 'Jingle Bells', points: 27 },
      { text: 'All I Want for Christmas Is You', points: 22 },
      { text: 'Rudolph the Red-Nosed Reindeer', points: 17 },
      { text: 'Silent Night', points: 13 },
      { text: 'Frosty the Snowman', points: 9 },
      { text: 'White Christmas', points: 6 },
      { text: 'Deck the Halls', points: 4 },
    ],
  },
  {
    id: 'ff-xmas-5',
    question: 'Name something you leave out or do for Santa on Christmas Eve.',
    theme: 'christmas',
    difficulty: 'easy',
    answers: [
      { text: 'Milk and Cookies', points: 42 },
      { text: 'Carrots for the Reindeer', points: 22 },
      { text: 'Hang Stockings', points: 14 },
      { text: 'Leave a Note / Drawing', points: 9 },
      { text: 'Go to Bed Early', points: 7 },
      { text: 'Track Santa Online', points: 4 },
    ],
  },

  // === GENERAL / 70s / MOVIES / FAMILY ROUNDS (7) ===
  {
    id: 'ff-gen-1',
    question: 'Name a 1970s rock or disco band everyone knows.',
    theme: 'general',
    difficulty: 'medium',
    answers: [
      { text: 'Queen', points: 24 },
      { text: 'Bee Gees', points: 22 },
      { text: 'ABBA', points: 18 },
      { text: 'Fleetwood Mac', points: 13 },
      { text: 'Led Zeppelin', points: 10 },
      { text: 'Eagles', points: 7 },
      { text: 'KISS', points: 4 },
    ],
  },
  {
    id: 'ff-gen-2',
    question: 'Name something you find in a movie theater.',
    theme: 'general',
    difficulty: 'easy',
    answers: [
      { text: 'Popcorn', points: 34 },
      { text: 'Big Screen / Projector', points: 19 },
      { text: 'Candy / Soda', points: 15 },
      { text: 'Sticky Floors', points: 12 },
      { text: 'Reclining Seats / Cup Holders', points: 10 },
      { text: 'Movie Trailers / Posters', points: 6 },
    ],
  },
  {
    id: 'ff-gen-3',
    question: 'Name a reason people are late to family dinner.',
    theme: 'general',
    difficulty: 'easy',
    answers: [
      { text: 'Traffic / Bad Weather', points: 29 },
      { text: 'Still Getting Ready', points: 23 },
      { text: 'Cooking / Finishing a Dish', points: 18 },
      { text: 'Kids Taking Forever', points: 14 },
      { text: 'Stopped at the Store', points: 9 },
      { text: 'Lost Track of Time', points: 5 },
    ],
  },
  {
    id: 'ff-gen-4',
    question: 'Name a classic board game that starts arguments.',
    theme: 'general',
    difficulty: 'easy',
    answers: [
      { text: 'Monopoly', points: 41 },
      { text: 'UNO', points: 20 },
      { text: 'Risk', points: 12 },
      { text: 'Scrabble', points: 10 },
      { text: 'Sorry!', points: 8 },
      { text: 'Catan', points: 6 },
    ],
  },
  {
    id: 'ff-gen-5',
    question: 'Name a famous movie quote almost anyone can finish.',
    theme: 'general',
    difficulty: 'medium',
    answers: [
      { text: 'May the Force be with you', points: 26 },
      { text: "I'll be back", points: 21 },
      { text: "Here's looking at you, kid", points: 14 },
      { text: "There's no place like home", points: 13 },
      { text: "You can't handle the truth", points: 10 },
      { text: 'Life is like a box of chocolates', points: 8 },
      { text: 'Phone home', points: 5 },
    ],
  },
  {
    id: 'ff-gen-6',
    question: 'Name a fashion trend from the 1970s or 1980s.',
    theme: 'general',
    difficulty: 'medium',
    answers: [
      { text: 'Bell-Bottom Jeans', points: 28 },
      { text: 'Big Hair / Mullets', points: 20 },
      { text: 'Neon Colors / Leg Warmers', points: 16 },
      { text: 'Platform Shoes', points: 14 },
      { text: 'Shoulder Pads', points: 10 },
      { text: 'Tie-Dye Shirts', points: 7 },
      { text: 'Leisure Suits', points: 3 },
    ],
  },
  {
    id: 'ff-gen-7',
    question: 'Name something people do on a cozy snow day indoors.',
    theme: 'general',
    difficulty: 'easy',
    answers: [
      { text: 'Watch Movies / Binge TV', points: 31 },
      { text: 'Drink Hot Chocolate / Coffee', points: 23 },
      { text: 'Sleep In / Take a Nap', points: 16 },
      { text: 'Play Board Games / Cards', points: 12 },
      { text: 'Bake / Make Soup', points: 10 },
      { text: 'Read a Book by the Fire', points: 6 },
    ],
  },
];

export const FAST_MONEY_SETS: FastMoneySet[] = [
  {
    id: 'fm-set-1',
    title: 'Holiday Express Round',
    questions: [
      {
        question: 'Name a topping you put on hot chocolate.',
        answers: [
          { text: 'Marshmallows', points: 48 },
          { text: 'Whipped Cream', points: 31 },
          { text: 'Peppermint / Candy Cane', points: 10 },
          { text: 'Cinnamon / Cocoa Powder', points: 6 },
          { text: 'Chocolate Syrup', points: 3 },
        ],
      },
      {
        question: 'Name one of Santa’s reindeer besides Rudolph.',
        answers: [
          { text: 'Dasher', points: 34 },
          { text: 'Dancer', points: 24 },
          { text: 'Blitzen', points: 16 },
          { text: 'Prancer', points: 12 },
          { text: 'Comet', points: 8 },
          { text: 'Vixen', points: 4 },
        ],
      },
      {
        question: 'Name something you put at the very top of a Christmas tree.',
        answers: [
          { text: 'Star', points: 54 },
          { text: 'Angel', points: 35 },
          { text: 'Bow / Ribbon', points: 7 },
          { text: 'Santa Hat', points: 2 },
        ],
      },
      {
        question: 'Name a side dish on the Christmas dinner table.',
        answers: [
          { text: 'Mashed Potatoes', points: 38 },
          { text: 'Stuffing / Dressing', points: 22 },
          { text: 'Green Bean Casserole', points: 14 },
          { text: 'Dinner Rolls', points: 12 },
          { text: 'Mac and Cheese', points: 8 },
          { text: 'Cranberry Sauce', points: 4 },
        ],
      },
      {
        question: 'Name something hard to wrap neatly.',
        answers: [
          { text: 'Bicycle', points: 31 },
          { text: 'Basketball / Ball', points: 26 },
          { text: 'Stuffed Animal', points: 18 },
          { text: 'Wine Bottle', points: 13 },
          { text: 'Guitar / Lamp', points: 8 },
        ],
      },
    ],
  },
  {
    id: 'fm-set-2',
    title: 'Pop Culture Blitz Round',
    questions: [
      {
        question: 'Name a famous movie directed by Steven Spielberg.',
        answers: [
          { text: 'Jurassic Park', points: 34 },
          { text: 'Jaws', points: 25 },
          { text: 'E.T. the Extra-Terrestrial', points: 20 },
          { text: 'Indiana Jones', points: 12 },
          { text: "Schindler's List", points: 6 },
        ],
      },
      {
        question: 'Name a musical instrument in a rock band.',
        answers: [
          { text: 'Electric Guitar', points: 45 },
          { text: 'Drums', points: 30 },
          { text: 'Bass Guitar', points: 14 },
          { text: 'Keyboard / Piano', points: 8 },
        ],
      },
      {
        question: 'Name a classic sitcom families watch in reruns.',
        answers: [
          { text: 'Friends', points: 30 },
          { text: 'Seinfeld', points: 24 },
          { text: 'I Love Lucy', points: 16 },
          { text: 'The Office', points: 15 },
          { text: 'The Golden Girls', points: 10 },
        ],
      },
      {
        question: 'Name something you always lose in your own house.',
        answers: [
          { text: 'Keys', points: 39 },
          { text: 'TV Remote', points: 27 },
          { text: 'Phone', points: 18 },
          { text: 'Glasses', points: 10 },
          { text: 'Single Sock', points: 4 },
        ],
      },
      {
        question: 'Name a snack people eat during a big TV game or movie.',
        answers: [
          { text: 'Popcorn', points: 33 },
          { text: 'Chips and Dip', points: 28 },
          { text: 'Pizza', points: 19 },
          { text: 'Nachos', points: 11 },
          { text: 'Wings', points: 7 },
        ],
      },
    ],
  },
];
