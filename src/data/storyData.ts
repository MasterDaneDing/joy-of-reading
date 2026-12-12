import { BodyAsset, Emotion, StoryActor, StoryGenre, StoryLocation } from '../types';

function asset(folder: string, file: string): string {
  return `${import.meta.env.BASE_URL}story-assets/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;
}

// ---------------------------------------------------------------------------
// Bodies for CharacterStudio (from EXPO26)
// ---------------------------------------------------------------------------
export const THEMED_BODIES: BodyAsset[] = [
  {
    id: 'school-hero',
    name: 'Red Star Tunic',
    src: 'make-you-bodies/school-hero.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'sunny-overalls',
    name: 'Sunny Overalls',
    src: 'make-you-bodies/sunny-overalls.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'sporty-tracksuit',
    name: 'Sporty Tracksuit',
    src: 'make-you-bodies/sporty-tracksuit.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'pink-cardigan',
    name: 'Berry Cardigan',
    src: 'make-you-bodies/pink-cardigan.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'explorer-vest',
    name: 'Lantau Explorer',
    src: 'make-you-bodies/explorer-vest.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'rainbow-sweater',
    name: 'Rainbow Sweater',
    src: 'make-you-bodies/rainbow-sweater.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'artist-apron',
    name: 'Artist Apron',
    src: 'make-you-bodies/artist-apron.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
  {
    id: 'cape-superstar',
    name: 'Sky Superstar',
    src: 'make-you-bodies/cape-superstar.png',
    neckX: 0.5,
    neckY: 0.22,
    headScale: 1.0,
    category: 'themed',
  },
];

const WARDROBE_NAMES: string[] = [
  'Red Tee & Yellow Shorts',
  'Sunshine Tee & Green Shorts',
  'Sky Blue Tee',
  'Green Stripe Tee',
  'Orange Star Tee',
  'Blue Overalls',
  'Cherry Tee & Blue Shorts',
  'Teddy Bear Tee',
  'Green Hoodie',
  'Blue Stripe Tee',
  'Yellow Tee & Purple Shorts',
  'Sailor Shirt',
  'Red Car Tee',
  'Orange Tee & Green Shorts',
  'Frog Tee',
  'Red Raglan Tee',
  'Navy Polo',
  'Green Stripe Polo',
  'Red Pocket Tee',
  'Blue Stripe Overalls',
  'Red Polo & Yellow Shorts',
  'Yellow Polo',
  'Green Stripe Shirt',
  'Sky Polo',
  'White Tee, Orange Trim',
  'Sky Pocket Shirt',
  'Green Raglan Tee',
  'Red Hoodie',
  'Sunshine Stripe Tee',
  'White Car Tee',
  'Blue Overalls & Red Shoes',
  'White Star Tee',
  'Mint Pocket Shirt',
  'Sailor Shirt & Khaki Shorts',
  'Orange Tee & Yellow Shorts',
  'Baby Blue Tee',
  'Teddy Bear Sweater',
  'Red Stripe Tee',
  'Green Pocket Shirt',
  'Blue Button Pyjamas',
  'Red Tee',
  'Royal Blue Tee',
  'Forest Green Tee',
  'Yellow Tee & Red Shorts',
  'Yellow Tee & Teal Shorts',
  'Sky Tee & Stripe Socks',
  'Sand Pocket Shirt',
  'Orange Hoodie',
  'Grey Hoodie',
  'White Polo & Stripe Socks',
  'Blue Henley',
  'Brown Explorer Vest',
  'Pink Collar Dress',
  'Lilac Dress',
  'Yellow Button Dress',
  'Rose Tunic Dress',
  'Green Floral Dress',
  'Bright Red Tee',
  'Cobalt Tee',
  'Sunshine Tee',
  'Blue Stripe Polo',
  'Green Tee & Khaki Shorts',
  'Orange Tee & Brown Shorts',
  'Sky Polo & Khaki Shorts',
  'Sand Shirt & Red Shoes',
  'Cherry Tee & Navy Shorts',
  'Mint Cargo Outfit',
  'Blue Overalls & Yellow Shirt',
  'Blue Breton Stripe',
  'Yellow Hoodie',
  'White Tank & Red Shorts',
  'Navy Tee & Grey Trousers',
  'Pink Party Dress',
  'Purple Daisy Dress',
  'Buttercup Dress',
  'Pink Floral Set',
  'Teal Tunic & Scarf',
];

export const WARDROBE_BODIES: BodyAsset[] = WARDROBE_NAMES.map((name, idx) => {
  const num = String(idx + 1).padStart(3, '0');
  return {
    id: `make-you-${num}`,
    name,
    src: `${import.meta.env.BASE_URL}make-you-bodies/${num}.png`,
    neckX: 0.5,
    neckY: 0.05,
    headScale: 1.0,
    category: 'wardrobe',
    tone: idx + 1 >= 41 ? 'deep' : 'light',
  };
});

export const ALL_BODIES: BodyAsset[] = [...THEMED_BODIES, ...WARDROBE_BODIES];

// ---------------------------------------------------------------------------
// Story Genres (for the Magic Story Wheel)
// ---------------------------------------------------------------------------
export interface GenreInfo {
  id: StoryGenre;
  label: string;
  color: string;
  textColor: string;
  emoji: string;
}

export const GENRES: GenreInfo[] = [
  { id: 'adventure', label: 'Adventure', color: '#f59e0b', textColor: '#2e231d', emoji: '🧭' },
  { id: 'detective', label: 'Detective', color: '#0284c7', textColor: '#ffffff', emoji: '🔍' },
  { id: 'fairy-tale', label: 'Fairy Tale', color: '#16a34a', textColor: '#ffffff', emoji: '✨' },
  { id: 'horror', label: 'Horror', color: '#7c3aed', textColor: '#ffffff', emoji: '👻' },
  { id: 'love-story', label: 'Love Story', color: '#ec4899', textColor: '#ffffff', emoji: '💖' },
  { id: 'true-story', label: 'True Story', color: '#e84a3a', textColor: '#ffffff', emoji: '📖' },
];

export function getGenreLabel(id: StoryGenre): string {
  return GENRES.find((g) => g.id === id)?.label || id;
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------
export const LOCATIONS: StoryLocation[] = [
  {
    id: 'castle',
    name: 'castle',
    src: asset('Locations', 'Castle.jpeg'),
    genres: ['fairy-tale', 'adventure', 'love-story'],
  },
  {
    id: 'cave',
    name: 'cave',
    src: asset('Locations', 'Cave.jpeg'),
    genres: ['horror', 'adventure'],
  },
  {
    id: 'dungeon',
    name: 'dungeon',
    src: asset('Locations', 'Dungeon.jpeg'),
    genres: ['horror', 'adventure'],
  },
  {
    id: 'gnome-village',
    name: 'gnome village',
    src: asset('Locations', 'Gnome Village.jpeg'),
    genres: ['fairy-tale', 'adventure', 'love-story'],
  },
  {
    id: 'magic-library',
    name: 'magic library',
    src: asset('Locations', 'Magic Library.jpeg'),
    genres: ['fairy-tale', 'adventure', 'love-story'],
  },
  {
    id: 'graveyard',
    name: 'graveyard',
    src: asset('Locations', 'graveyard.jpeg'),
    genres: ['horror'],
  },
  {
    id: 'swamp',
    name: 'swamp',
    src: asset('Locations', 'swamp.jpeg'),
    genres: ['horror', 'adventure'],
  },
  {
    id: 'sham-shui-po',
    name: 'Sham Shui Po Sports Ground',
    src: asset('Locations', 'Sham Shui Po Sports Ground.jpeg'),
    genres: ['detective', 'love-story'],
  },
  {
    id: 'superluck-centre',
    name: 'Superluck Centre',
    src: asset('Locations', 'Superluck Centre.jpeg'),
    genres: ['detective', 'love-story'],
  },
  {
    id: 'yat-tung-estate',
    name: 'Yat Tung Estate',
    src: asset('Locations', 'Yat Tung Estate.jpeg'),
    genres: ['detective', 'love-story'],
  },
  {
    id: 'yat-tung-market',
    name: 'Yat Tung Market',
    src: asset('Locations', 'Yat Tung Market.jpeg'),
    genres: ['detective', 'love-story'],
  },
  {
    id: 'tung-chung-before-after',
    name: 'Tung Chung Golden Ox Square',
    src: asset('Locations', 'Tung Chung before after.jpeg'),
    genres: ['true-story'],
  },
  {
    id: 'hk-1920s',
    name: 'Hong Kong in the 1920s',
    src: asset('Locations', 'Hong Kong 1920s.jpg'),
    genres: ['true-story'],
  },
];

// ---------------------------------------------------------------------------
// Story Actors (inferred from folder & file names)
// ---------------------------------------------------------------------------
export const MONSTERS: StoryActor[] = [
  {
    id: 'ghost',
    name: 'Ghost',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Interested_ghost_on_transparent_…_19c5da0c.png'),
      scared: asset('Monsters', 'Scared_ghost_transparent_background_cebea48e.png'),
      thinking: asset('Monsters', 'Ghost_thinking_a8f1c648.png'),
      love: asset('Monsters', 'Ghost_in_love_a73f99e2.png'),
      angry: asset('Monsters', 'Angry_Ghost,_transparent_background_3a01ea53.png'),
    },
  },
  {
    id: 'kappa',
    name: 'Kappa',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Interested_Kappa_26834946.png'),
      scared: asset('Monsters', 'Scared_kappa_51f85b9f.png'),
      thinking: asset('Monsters', 'Thinking_Kappa_transparent_backg…_ce165a14.png'),
      love: asset('Monsters', 'Kappa_in_Love_f62ef9bf.png'),
      angry: asset('Monsters', 'Angry_Kappa,_transparent_background_e5e0ecf9.png'),
    },
  },
  {
    id: 'mummy',
    name: 'Mummy',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Mummy_on_transparent_background_6bdc9af9.png'),
      scared: asset('Monsters', 'Scared_mummy_2cb9bc75.png'),
      thinking: asset('Monsters', 'Mummy_thinking_5e32d1ac.png'),
      love: asset('Monsters', 'Mummy_in_love_7583ef83.png'),
      angry: asset('Monsters', 'Angry_Mummy,_transparent_background_c08318b1.png'),
    },
  },
  {
    id: 'vampire',
    name: 'Vampire',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Vampire_standing_transparent_bac…_a377a1de.png'),
      scared: asset('Monsters', 'Scared_vampire_transparent_backg…_5cb3c699.png'),
      thinking: asset('Monsters', 'Vampire_thinking_dbc9668f.png'),
      love: asset('Monsters', 'Vampire_in_Love_b7a7af9b.png'),
      angry: asset('Monsters', 'Angry_vampire_on_transparent_bac…_ce0acd97.png'),
    },
  },
  {
    id: 'werewolf',
    name: 'Werewolf',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Werewolf_on_transparent_background_1048dde5.png'),
      scared: asset('Monsters', 'Scared_werewolf_transparent_back…_07af07a2.png'),
      thinking: asset('Monsters', 'Thinking_werewolf_512639be.png'),
      love: asset('Monsters', 'Werewolf_in_love_7af092d2.png'),
      angry: asset('Monsters', 'Angry_werewolf_isolated_background_292844de.png'),
    },
  },
  {
    id: 'chinese-vampire',
    name: 'Chinese Vampire',
    isNamed: false,
    gender: 'male',
    category: 'monster',
    sprites: {
      neutral: asset('Monsters', 'Chinese_vampire_character_fc35bf14.png'),
      scared: asset('Monsters', 'Chinese_vampire_with_blue_color_fbe38dfc.png'),
      love: asset('Monsters', 'Chinese_vampire_in_love_f90da395.png'),
    },
  },
];

export const ADVENTURERS: StoryActor[] = [
  {
    id: 'alan-quartermain',
    name: 'Alan Quartermain',
    isNamed: true,
    gender: 'male',
    category: 'adventurer',
    sprites: {
      neutral: asset('Real Adventurers', 'Alan_Quartermain_thinking_d6f2d0bf.png'),
      thinking: asset('Real Adventurers', 'Alan_Quartermain_thinking_d6f2d0bf.png'),
      scared: asset('Real Adventurers', 'Alan_Quartermain_looking_scared_7d7f9364.png'),
      fight: asset('Real Adventurers', 'Alan_Quartermain_ready_to_fight_39682690.png'),
      love: asset('Real Adventurers', 'Alan Quartermain Tears.png'),
    },
  },
  {
    id: 'captain-nemo',
    name: 'Captain Nemo',
    isNamed: true,
    gender: 'male',
    category: 'adventurer',
    sprites: {
      neutral: asset('Real Adventurers', 'Captain_Nemo_thinking_b19c8cee.png'),
      thinking: asset('Real Adventurers', 'Captain_Nemo_thinking_b19c8cee.png'),
      scared: asset('Real Adventurers', 'Captain_Nemo_looking_scared_abdc43d8.png'),
      fight: asset('Real Adventurers', 'Captain_Nemo_ready_to_fight_5b23d0ce.png'),
      love: asset('Real Adventurers', 'Character_wiping_tears_happily_e509e1fc.png'),
    },
  },
  {
    id: 'zheng-he',
    name: 'Zheng He',
    isNamed: true,
    gender: 'male',
    category: 'adventurer',
    sprites: {
      neutral: asset('Real Adventurers', 'Zheng_He_thinking_6d64ed29.png'),
      thinking: asset('Real Adventurers', 'Zheng_He_thinking_6d64ed29.png'),
      scared: asset('Real Adventurers', 'Zheng_He_looking_scared_48955ac6.png'),
      fight: asset('Real Adventurers', 'Zheng_He_preparing_to_fight_394a0098.png'),
      love: asset('Real Adventurers', 'Zhang He Wiping Tears.png'),
    },
  },
];

export const DETECTIVES: StoryActor[] = [
  {
    id: 'judge-dee',
    name: 'Judge Dee',
    isNamed: true,
    gender: 'male',
    category: 'detective',
    sprites: { neutral: asset('Detectives', 'Judge Dee.png') },
  },
  {
    id: 'madam-feng',
    name: 'Madam Feng',
    isNamed: true,
    gender: 'female',
    category: 'detective',
    sprites: { neutral: asset('Detectives', 'Madam Feng.png') },
  },
  {
    id: 'sherlock-holmes',
    name: 'Sherlock Holmes',
    isNamed: true,
    gender: 'male',
    category: 'detective',
    sprites: { neutral: asset('Detectives', 'Sherlock Holmes.png') },
  },
];

export const FAIRYTALE_CHARS: StoryActor[] = [
  {
    id: 'gingerbread-man',
    name: 'Gingerbread Man',
    isNamed: false,
    gender: 'male',
    category: 'fairytale',
    sprites: { neutral: asset('Fairytale Characters', 'Gingerbread Man.png') },
  },
  {
    id: 'little-red-riding-hood',
    name: 'Little Red Riding Hood',
    isNamed: true,
    gender: 'female',
    category: 'fairytale',
    sprites: { neutral: asset('Fairytale Characters', 'Little Red Riding Hood.png') },
  },
  {
    id: 'ye-xian',
    name: 'Ye Xian',
    isNamed: true,
    gender: 'female',
    category: 'fairytale',
    sprites: { neutral: asset('Fairytale Characters', 'Ye Xian.png') },
  },
];

export const LOVE_CHARS: StoryActor[] = [
  {
    id: 'beast-man',
    name: 'Beast Man',
    isNamed: false,
    gender: 'male',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Beast Man.png') },
  },
  {
    id: 'cardboard-lady',
    name: 'Cardboard Lady',
    isNamed: false,
    gender: 'female',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Cardboard_lady.png') },
  },
  {
    id: 'female-ghost',
    name: 'Female Ghost',
    isNamed: false,
    gender: 'female',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Female Ghost.png') },
  },
  {
    id: 'female-kappa',
    name: 'Female Kappa',
    isNamed: false,
    gender: 'female',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Female Kappa.png') },
  },
  {
    id: 'grandma-heart',
    name: 'Grandma Heart',
    isNamed: true,
    gender: 'female',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Grandma_Heart.png') },
  },
  {
    id: 'knight',
    name: 'Knight',
    isNamed: false,
    gender: 'male',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Knight.png') },
  },
  {
    id: 'prince',
    name: 'Prince',
    isNamed: false,
    gender: 'male',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Prince.png') },
  },
  {
    id: 'princess',
    name: 'Princess',
    isNamed: false,
    gender: 'female',
    category: 'love',
    sprites: { neutral: asset('Love Story Characters', 'Princess_wearing_pink_dress_2e05a5f7.png') },
  },
];

export const BAD_GUYS: StoryActor[] = [
  {
    id: 'gangster',
    name: 'gangster',
    isNamed: false,
    category: 'badguy',
    sprites: { neutral: asset('Bad guys', 'Gangster_character_drawn_a2fce900.png') },
  },
  {
    id: 'mongolian-bandit',
    name: 'Mongolian bandit',
    isNamed: false,
    category: 'badguy',
    sprites: { neutral: asset('Bad guys', 'Mongolian_bandit_character_art_e1ba8d57.png') },
  },
  {
    id: 'ninja',
    name: 'ninja',
    isNamed: false,
    category: 'badguy',
    sprites: { neutral: asset('Bad guys', 'Ninja_drawing_sword_af745297.png') },
  },
  {
    id: 'pirate',
    name: 'pirate',
    isNamed: false,
    category: 'badguy',
    sprites: { neutral: asset('Bad guys', 'Pirate_character_drawn_in_art_a49fbda3.png') },
  },
  {
    id: 'robber',
    name: 'robber',
    isNamed: false,
    category: 'badguy',
    sprites: { neutral: asset('Bad guys', 'Robber_character_drawn_in_style_9ac6e33b.png') },
  },
];

export const DEAD_FOODS: StoryActor[] = [
  {
    id: 'dead-fishball',
    name: 'dead fishball',
    isNamed: false,
    category: 'dead',
    sprites: { neutral: asset('Dead', 'Dead Fishball.webp') },
  },
  {
    id: 'dead-pizza',
    name: 'dead pizza',
    isNamed: false,
    category: 'dead',
    sprites: { neutral: asset('Dead', 'Dead Pizza.png') },
  },
  {
    id: 'dead-ice-cream',
    name: 'dead ice-cream',
    isNamed: false,
    category: 'dead',
    sprites: { neutral: asset('Dead', 'Ice-cream Dead.webp') },
  },
];

export const ALL_COMPANION_POOL: StoryActor[] = [
  ...MONSTERS,
  ...ADVENTURERS,
  ...DETECTIVES,
  ...FAIRYTALE_CHARS,
];

export function actorDisplayName(actor: StoryActor, capitalize = true): string {
  if (actor.isNamed) return actor.name;
  return `${capitalize ? 'The' : 'the'} ${actor.name}`;
}

export function getActorSprite(actor: StoryActor, emotion: Emotion = 'neutral'): string {
  return actor.sprites[emotion] || actor.sprites.neutral;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickUnused<T extends { id: string }>(arr: T[], usedIds: string[]): T {
  const unused = arr.filter((item) => !usedIds.includes(item.id));
  return pickRandom(unused.length > 0 ? unused : arr);
}

export function pickLocationForGenre(
  genre: StoryGenre,
  usedLocationIds: string[] = []
): StoryLocation {
  const matches = LOCATIONS.filter((l) => l.genres.includes(genre));
  const unusedMatches = matches.filter((l) => !usedLocationIds.includes(l.id));
  if (unusedMatches.length > 0) return pickRandom(unusedMatches);

  const anyUnused = LOCATIONS.filter((l) => !usedLocationIds.includes(l.id));
  if (anyUnused.length > 0) return pickRandom(anyUnused);

  return pickRandom(matches.length > 0 ? matches : LOCATIONS);
}

export function pickHeterosexualLoveTarget(partner: StoryActor): StoryActor {
  const desiredGender: 'male' | 'female' =
    partner.gender === 'female' ? 'male' : 'female';
  const candidates = LOVE_CHARS.filter(
    (c) => c.gender === desiredGender && c.id !== partner.id
  );
  return pickRandom(candidates.length > 0 ? candidates : LOVE_CHARS);
}

export interface GeneratedSceneResult {
  location: StoryLocation;
  text: string;
  newCompanion?: StoryActor; // set on Page 2
  loveTarget?: StoryActor; // set when a love story occurs
  companionEmotion: Emotion;
  sceneActors: {
    actor: StoryActor;
    emotion: Emotion;
    x: number;
    y: number;
    scale: number;
  }[];
}

export function generateStoryScene(
  pageNumber: number,
  genre: StoryGenre,
  playerName: string,
  companion: StoryActor | null,
  options?: {
    usedLocationIds?: string[];
    usedActorIds?: string[];
    visitedGenres?: StoryGenre[];
    previousLoveTarget?: StoryActor | null;
  }
): GeneratedSceneResult {
  const usedLocationIds = options?.usedLocationIds || [];
  const usedActorIds = options?.usedActorIds || [];
  const visitedGenres = options?.visitedGenres || [];
  const previousLoveTarget = options?.previousLoveTarget || null;

  const location = pickLocationForGenre(genre, usedLocationIds);
  const safeName = playerName.trim() || 'Reader';
  const isRepeatGenre = pageNumber > 2 && visitedGenres.includes(genre);
  const repeatPrefix = isRepeatGenre
    ? `What!? I'm back in a ${getGenreLabel(genre)} story! I did not expect that! `
    : '';

  // Page 2 establishes the companion character who follows "you" through Pages 3-8
  if (pageNumber === 2 || !companion) {
    switch (genre) {
      case 'horror': {
        const monster = pickUnused(MONSTERS, usedActorIds);
        return {
          location,
          newCompanion: monster,
          companionEmotion: 'angry',
          text: `Oh no! I felt frightened! I was in a horror story! I was in a scary ${location.name}. What is that over there? Oh no! It's ${actorDisplayName(monster, false)}! The magic story wheel is bringing us to another story!`,
          sceneActors: [],
        };
      }
      case 'fairy-tale': {
        const ftChar = pickUnused(FAIRYTALE_CHARS, usedActorIds);
        return {
          location,
          newCompanion: ftChar,
          companionEmotion: 'neutral',
          text: `Oh! I'm in a fairy tale land, at a ${location.name}! Hey! I know that character, it's ${actorDisplayName(ftChar, false)}! It's a popular fairy tale! The magic story wheel is bringing us to another story!`,
          sceneActors: [],
        };
      }
      case 'love-story': {
        const speaker = pickRandom(ALL_COMPANION_POOL);
        const loveTarget = pickHeterosexualLoveTarget(speaker);
        return {
          location,
          newCompanion: speaker,
          loveTarget,
          companionEmotion: 'love',
          text: `Where am I? Oh, I'm in a love story at ${location.name}! How embarrassing! I saw ${actorDisplayName(speaker, false)} talking to ${actorDisplayName(loveTarget, false)}. "Oh I love you, so much!" said ${actorDisplayName(speaker, false)}. "Oh, I am so happy. I love you too!" said ${actorDisplayName(loveTarget, false)}. Luckily, the magic story wheel was taking us away!`,
          sceneActors: [
            { actor: loveTarget, emotion: 'love', x: 0.78, y: 0.68, scale: 0.95 },
          ],
        };
      }
      case 'adventure': {
        const adv = pickUnused(ADVENTURERS, usedActorIds);
        const badGuy = pickUnused(BAD_GUYS, usedActorIds);
        return {
          location,
          newCompanion: adv,
          companionEmotion: 'fight',
          text: `Wow! It's the famous adventurer, ${adv.name}! We were in a ${location.name}. "Can you help me, ${safeName}?" asked ${adv.name}. "We need to defeat this ${badGuy.name}." "Ok!" I said. Luckily the magic story wheel took us away!`,
          sceneActors: [
            { actor: badGuy, emotion: 'neutral', x: 0.79, y: 0.68, scale: 0.95 },
          ],
        };
      }
      case 'true-story': {
        const someone = pickRandom([...MONSTERS, ...ADVENTURERS, ...DETECTIVES]);
        const trueIntro =
          location.id === 'hk-1920s'
            ? `Wow! I went back in time. I am in Hong Kong, but it is the 1920's. Hong Kong was very different before. True stories are really interesting!`
            : `Oh! I can see Tung Chung in the past, and Yat Tung Estate now. Wow! Tung Chung was so different before. True stories can be interesting too!`;
        return {
          location,
          newCompanion: someone,
          companionEmotion: 'thinking',
          text: `${trueIntro} Who is that over there? It's ${actorDisplayName(someone, false)}! The magic story wheel is bringing us to another story!`,
          sceneActors: [],
        };
      }
      case 'detective': {
        const det = pickUnused(DETECTIVES, usedActorIds);
        const food = pickUnused(DEAD_FOODS, usedActorIds);
        return {
          location,
          newCompanion: det,
          companionEmotion: 'thinking',
          text: `I was somewhere in Hong Kong, at ${location.name}! Look! It's that famous detective: ${det.name}. "Can you help me? There's been a murder! Someone has murdered this ${food.name}!" said ${det.name}. "I don't think you can murder food!" I said. It didn't matter, because the magic story wheel took us away!`,
          sceneActors: [
            { actor: food, emotion: 'neutral', x: 0.78, y: 0.76, scale: 0.72 },
          ],
        };
      }
    }
  }

  // Pages 3-7: Companion follows "you" across the story!
  const compName = actorDisplayName(companion, true);
  const compNameLower = actorDisplayName(companion, false);

  switch (genre) {
    case 'love-story': {
      const loveTarget =
        isRepeatGenre && previousLoveTarget
          ? previousLoveTarget
          : pickHeterosexualLoveTarget(companion);
      const adjective = loveTarget.gender === 'male' ? 'handsome' : 'beautiful';

      if (isRepeatGenre && previousLoveTarget) {
        return {
          location,
          loveTarget,
          companionEmotion: 'love',
          text: `${repeatPrefix}Suddenly, we were in ${location.name}. ${compName} saw ${actorDisplayName(loveTarget, false)} again! "Oh my love, I never thought I would see you again!" ${compNameLower} shouted. "I love you too, my dear!" said ${actorDisplayName(loveTarget, false)}. Luckily the magic story wheel took us away!`,
          sceneActors: [
            { actor: loveTarget, emotion: 'love', x: 0.79, y: 0.66, scale: 0.95 },
          ],
        };
      }

      return {
        location,
        loveTarget,
        companionEmotion: 'love',
        text: `${repeatPrefix}Suddenly, we were in ${location.name}. ${compName} saw a ${adjective} ${loveTarget.name}. "Oh, I love you so much my darling!" said ${compNameLower}. "Oh, so touching!" said ${actorDisplayName(loveTarget, false)}. "I love you too, my dear!" Oh no! We're in a love story! Luckily the magic story wheel took us away!`,
        sceneActors: [
          { actor: loveTarget, emotion: 'love', x: 0.79, y: 0.66, scale: 0.95 },
        ],
      };
    }
    case 'horror': {
      const monster = pickUnused(MONSTERS, usedActorIds);
      return {
        location,
        companionEmotion: 'scared',
        text: `${repeatPrefix}Oh no! ${compName} and I landed in a spooky ${location.name}! Suddenly, ${actorDisplayName(monster, false)} jumped out from the shadows! ${compName} looked so frightened! Luckily, the magic story wheel spun us away!`,
        sceneActors: [
          { actor: monster, emotion: 'angry', x: 0.79, y: 0.68, scale: 0.95 },
        ],
      };
    }
    case 'fairy-tale': {
      const ftChar = pickUnused(FAIRYTALE_CHARS, usedActorIds);
      return {
        location,
        companionEmotion: 'neutral',
        text: `${repeatPrefix}Whoosh! ${compName} and I arrived at a magical ${location.name}! We bumped into ${actorDisplayName(ftChar, false)}, who waved hello! "What a wonderful fairy tale!" I said. Then the magic story wheel started spinning again!`,
        sceneActors: [
          { actor: ftChar, emotion: 'neutral', x: 0.78, y: 0.68, scale: 0.92 },
        ],
      };
    }
    case 'adventure': {
      const badGuy = pickUnused(BAD_GUYS, usedActorIds);
      return {
        location,
        companionEmotion: 'fight',
        text: `${repeatPrefix}Whoa! ${compName} and I were exploring a ${location.name}! Suddenly, a sneaky ${badGuy.name} blocked our path! "${safeName}, get ready!" shouted ${compNameLower}. Before we knew it, the magic story wheel whisked us away!`,
        sceneActors: [
          { actor: badGuy, emotion: 'neutral', x: 0.79, y: 0.68, scale: 0.95 },
        ],
      };
    }
    case 'true-story': {
      const trueText =
        location.id === 'hk-1920s'
          ? `Wow! I went back in time. ${compName} and I are in Hong Kong, but it is the 1920's. Hong Kong was very different before. True stories are really interesting!`
          : `Look, ${compNameLower}! We travelled back in time to Tung Chung Golden Ox Square, and then forward to Yat Tung Estate today! "History is amazing!" said ${compNameLower}.`;
      return {
        location,
        companionEmotion: 'thinking',
        text: `${repeatPrefix}${trueText} Soon, the magic story wheel was taking us to another story!`,
        sceneActors: [],
      };
    }
    case 'detective': {
      const det = pickUnused(DETECTIVES, usedActorIds);
      const food = pickUnused(DEAD_FOODS, usedActorIds);
      return {
        location,
        companionEmotion: 'thinking',
        text: `${repeatPrefix}${compName} and I landed at ${location.name} in Hong Kong! ${det.name} ran up holding a magnifying glass. "Another mystery! Someone ate—I mean murdered—this ${food.name}!" "Haha!" laughed ${compNameLower}. Then the magic story wheel took us away!`,
        sceneActors: [
          { actor: det, emotion: 'neutral', x: 0.73, y: 0.68, scale: 0.88 },
          { actor: food, emotion: 'neutral', x: 0.86, y: 0.78, scale: 0.62 },
        ],
      };
    }
  }
}
