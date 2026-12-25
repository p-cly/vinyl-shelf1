export type Format = 'vinyl' | 'cd';
export type Zone = 'shelf' | 'wall' | 'crate';
export type Pattern = 'solid' | 'clear' | 'splatter' | 'marble' | 'picture';

export type Item = {
  id: string;
  albumId: string;
  format: Format;
  title: string;
  artist: string;
  year: string;
  cover: string;          // 1000px
  thumb: string;          // 300px
  size: 7 | 10 | 12;      // inches (vinyl)
  discs: number;
  color: string;
  colorName: string;
  pattern: Pattern;
  variant: string;
  tilt: number;
  appleUrl?: string;
  spotifyUrl: string;
  audioUrl?: string;      // user's own upload → full-length playback
  audioPath?: string;
  audioName?: string;
  addedBy: string;
  addedAt: number;
};

export type Member = { id: string; name: string; emoji: string; token?: string };

export type Room = {
  code: string;
  name: string;
  rev: number;
  createdAt: number;
  members: Member[];
  coins: number;
  owned: string[];
  night: boolean;
  items: Record<string, Item>;
  order: string[];              // inventory / spine order
  shelf: (string | null)[];     // 8 face-out
  wall: (string | null)[];      // 8 hung
};

export type Session = { code: string; memberId: string; token: string; name: string };

export type AlbumResult = {
  albumId: string; title: string; artist: string; year: string;
  cover: string; thumb: string; tracks: number; appleUrl?: string;
};

export type Track = { n: number; disc: number; name: string; preview?: string; ms: number };

export type Variant = {
  id: number; label: string; format: Format; size: 7 | 10 | 12;
  discs: number; color: string; colorName: string; pattern: Pattern;
};

export type Action =
  | { t: 'buy'; id: string }
  | { t: 'add'; item: Item }
  | { t: 'remove'; id: string }
  | { t: 'place'; id: string; zone: 'shelf' | 'wall'; index: number }
  | { t: 'unplace'; id: string }
  | { t: 'reorder'; id: string; beforeId: string | null }
  | { t: 'patch'; id: string; patch: Partial<Item> }
  | { t: 'tilt'; id: string }
  | { t: 'shuffle' }
  | { t: 'night'; value: boolean }
  | { t: 'rename'; name: string };