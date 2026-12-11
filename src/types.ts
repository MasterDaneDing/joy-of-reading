export type FacePartKind = 'head' | 'hair' | 'eyes' | 'nose' | 'mouth';
export type DressTabKind = FacePartKind | 'glasses';

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DressPart {
  id: string;
  kind: FacePartKind | 'body';
  src: string;
  w: number;
  h: number;
  tone?: 'light' | 'deep';
  scarf?: boolean;
  frame?: Frame;
}

export interface Adjust {
  x: number;
  y: number;
  s: number;
}

export type GlassesStyle =
  | 'round-black'
  | 'round-blue'
  | 'square-black'
  | 'square-blue';

export interface FaceBuildState {
  head: string | null;
  hair: string | null;
  eyes: string | null;
  nose: string | null;
  mouth: string | null;
  glasses: GlassesStyle | null;
  skin: string;
  adjust: Record<FacePartKind, Adjust>;
}

export function freshFaceAdjust(): Record<FacePartKind, Adjust> {
  return {
    head: { x: 0, y: 0, s: 1 },
    hair: { x: 0, y: 0, s: 1 },
    eyes: { x: 0, y: 0, s: 1 },
    nose: { x: 0, y: 0, s: 1 },
    mouth: { x: 0, y: 0, s: 1 },
  };
}

export function clampAdjust(a: Partial<Adjust> | null | undefined): Adjust {
  const s = typeof a?.s === 'number' && Number.isFinite(a.s) ? a.s : 1;
  const x = typeof a?.x === 'number' && Number.isFinite(a.x) ? a.x : 0;
  const y = typeof a?.y === 'number' && Number.isFinite(a.y) ? a.y : 0;
  return {
    x: Math.min(220, Math.max(-220, x)),
    y: Math.min(260, Math.max(-260, y)),
    s: Math.min(2.4, Math.max(0.2, s)),
  };
}

export interface BodyAsset {
  id: string;
  name: string;
  src: string;
  neckX: number;
  neckY: number;
  headScale: number;
  category: 'themed' | 'wardrobe';
  tone?: 'light' | 'deep';
}

export type FaceMode = 'build' | 'draw' | 'photo';

export interface Character {
  id: string;
  name: string;
  faceMode: FaceMode;
  headDataUrl: string;
  faceBuild?: FaceBuildState;
  drawnFaceDataUrl?: string;
  photoHeadDataUrl?: string;
  skinColor?: string;
  bodyId: string;
  bodySrc: string;
  recoloredBodyDataUrl?: string;
  headOffsetX: number;
  headOffsetY: number;
  headScale: number;
  headTilt: number;
  bodyScale?: number;
  neckX: number;
  neckY: number;
  baseHeadScale: number;
}

export interface PlacedCharacter {
  charId: string;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  zIndex: number;
}

export type StoryGenre =
  | 'adventure'
  | 'detective'
  | 'fairy-tale'
  | 'horror'
  | 'love-story'
  | 'true-story';

export type Emotion = 'neutral' | 'scared' | 'thinking' | 'love' | 'angry' | 'fight';

export interface StoryActor {
  id: string;
  name: string;
  isNamed: boolean; // e.g., Judge Dee, Alan Quartermain -> no "The" prefix; monsters -> "The Ghost"
  gender?: 'male' | 'female';
  category: 'monster' | 'adventurer' | 'detective' | 'fairytale' | 'love' | 'badguy' | 'dead';
  sprites: Partial<Record<Emotion, string>> & { neutral: string };
}

export interface StoryLocation {
  id: string;
  name: string;
  src: string;
  genres: StoryGenre[];
}

export interface GeneratedStoryPage {
  pageNumber: number; // 1..9
  genre?: StoryGenre;
  location?: StoryLocation;
  text: string;
  // Actors shown on stage alongside "Me" (and companion)
  sceneActors: {
    actor: StoryActor;
    emotion: Emotion;
    x: number;
    y: number;
    scale: number;
    flipX?: boolean;
  }[];
  // Per-page override of the player's character (e.g. if they changed their face for a ghost!)
  playerCharacter: Character;
  playerPlacement: PlacedCharacter;
  companionPlacement?: PlacedCharacter;
}
