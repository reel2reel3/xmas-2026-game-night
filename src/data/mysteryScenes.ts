import type { ItemDifficulty, ItemTheme } from '../types/game';

export interface MysterySceneItem {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
  hint: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

export const MYSTERY_SCENES: MysterySceneItem[] = [
  {
    id: 'ms-1',
    title: "Santa's Sleigh Flying Over Snowy Rooftops",
    imageUrl: '/scenes/santas-sleigh.jpg',
    category: 'Christmas Classics',
    hint: 'A magical midnight delivery high above a sleepy winter town.',
    theme: 'christmas',
    difficulty: 'easy',
  },
  {
    id: 'ms-2',
    title: "Santa's North Pole Toy Workshop",
    imageUrl: '/scenes/north-pole-workshop.jpg',
    category: 'Christmas Classics',
    hint: 'Elves, wooden trains, and gift-wrapping benches working overtime!',
    theme: 'christmas',
    difficulty: 'easy',
  },
  {
    id: 'ms-3',
    title: 'Gingerbread Candy Village',
    imageUrl: '/scenes/gingerbread-village.jpg',
    category: 'Holiday Treats',
    hint: 'A delicious frosted town made of cookies, icing, and peppermint swirls.',
    theme: 'christmas',
    difficulty: 'easy',
  },
  {
    id: 'ms-4',
    title: 'Cozy Christmas Living Room & Tree',
    imageUrl: '/scenes/christmas-fireplace.jpg',
    category: 'Holiday Hearth',
    hint: 'Stockings by the crackling fire and wrapped presents under glowing branches.',
    theme: 'christmas',
    difficulty: 'easy',
  },
  {
    id: 'ms-5',
    title: 'The Polar Express Steam Train in Snow',
    imageUrl: '/scenes/polar-train.jpg',
    category: 'Holiday Movies',
    hint: 'All aboard! A glowing locomotive steaming through a snowy midnight forest.',
    theme: 'christmas',
    difficulty: 'medium',
  },
  {
    id: 'ms-6',
    title: 'Snowman & Ice Skaters in Winter Park',
    imageUrl: '/scenes/snowman-park.jpg',
    category: 'Winter Wonderland',
    hint: 'Gliding across a frozen pond beside a friendly carrot-nosed snow pal.',
    theme: 'christmas',
    difficulty: 'easy',
  },
  {
    id: 'ms-7',
    title: 'Holiday Suburban House Lit Up in Snow (Home Alone)',
    imageUrl: '/scenes/home-alone-house.jpg',
    category: 'Holiday Movies',
    hint: 'A classic brick family home glowing with Christmas lights—watch out for booby traps!',
    theme: 'christmas',
    difficulty: 'medium',
  },
  {
    id: 'ms-8',
    title: 'The Nutcracker Soldier & Magical Christmas Stage',
    imageUrl: '/scenes/nutcracker-ballet.jpg',
    category: 'Holiday Traditions',
    hint: 'A festive ballet stage starring a wooden soldier and dancing snowflakes.',
    theme: 'christmas',
    difficulty: 'medium',
  },
  {
    id: 'ms-9',
    title: '1970s Rainbow Disco Dance Floor & Mirror Ball',
    imageUrl: '/scenes/disco-dance-floor.jpg',
    category: '70s Retro',
    hint: 'Groovy glowing floor tiles spinning beneath a sparkling silver sphere.',
    theme: 'general',
    difficulty: 'medium',
  },
  {
    id: 'ms-10',
    title: 'Retro Classic Drive-In Movie Theater',
    imageUrl: '/scenes/retro-drive-in.jpg',
    category: 'Classic Movies',
    hint: 'Vintage cars parked under the stars facing a giant outdoor cinema screen.',
    theme: 'general',
    difficulty: 'medium',
  },
  {
    id: 'ms-11',
    title: 'Snowy Alpine Ski Chalet & Chairlift',
    imageUrl: '/scenes/alpine-ski-chalet.jpg',
    category: 'Winter Escapes',
    hint: 'A cozy wooden mountain lodge nestled beside powdery slopes and lifts.',
    theme: 'general',
    difficulty: 'hard',
  },
  {
    id: 'ms-12',
    title: 'Christmas Palm Tree on a Moonlit Beach',
    imageUrl: '/scenes/tropical-christmas.jpg',
    category: 'Holiday Twist',
    hint: 'Mele Kalikimaka! Twinkling ornaments strung on tropical fronds by the ocean.',
    theme: 'christmas',
    difficulty: 'hard',
  },
];
