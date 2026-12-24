import type { Action, Item, Room, Zone } from './types';

export const SLOTS = 8;
export const START_COINS = 30;
export const COINS_PER_ALBUM = 3;

export const FURNITURE = [
  { id: 'shelf',     name: 'Record Shelf',  price: 12, emoji: '🪵', blurb: 'Oak ledge · 8 face-out slots + a spine bin below' },
  { id: 'turntable', name: 'Turntable',     price: 18, emoji: '🎚️', blurb: 'Drop an LP on it · spins at 33⅓' },
  { id: 'cdplayer',  name: 'CD Player',     price: 14, emoji: '💿', blurb: 'Drop a CD on it · iridescent spin' },
  { id: 'rug',       name: 'Wool Rug',      price: 6,  emoji: '🧶', blurb: 'Soft underfoot' },
  { id: 'plant',     name: 'Monstera',      price: 4,  emoji: '🪴', blurb: 'Thrives on neglect' },
  { id: 'lamp',      name: 'Paper Lamp',    price: 6,  emoji: '🏮', blurb: 'Warm little glow' },
  { id: 'lights',    name: 'Fairy Lights',  price: 5,  emoji: '✨', blurb: 'Strung along the wall' },
  { id: 'cat',       name: 'Sleepy Cat',    price: 10, emoji: '🐈', blurb: 'Naps through every B-side' },
] as const;

export const uid = () => Math.random().toString(36).slice(2, 10);

export const spineWidth = (i: Item) =>
  i.format === 'cd' ? 13 : i.size === 7 ? 8 : i.discs > 1 ? 16 : 10;

/** real-world sleeve scale, relative to a 12" LP (31.5cm) */
export const sleeveScale = (i: Item) =>
  i.format === 'cd' ? 0.46 : i.size === 7 ? 0.58 : i.size === 10 ? 0.83 : 1;

export const locate = (r: Room, id: string): { zone: Zone; index: number } => {
  const s = r.shelf.indexOf(id);
  if (s >= 0) return { zone: 'shelf', index: s };
  const w = r.wall.indexOf(id);
  if (w >= 0) return { zone: 'wall', index: w };
  return { zone: 'crate', index: r.order.indexOf(id) };
};

export const crateItems = (r: Room) =>
  r.order.filter((id) => r.items[id] && !r.shelf.includes(id) && !r.wall.includes(id));

const strip = (r: Room, id: string) => {
  r.shelf = r.shelf.map((x) => (x === id ? null : x));
  r.wall = r.wall.map((x) => (x === id ? null : x));
};

export function newRoom(code: string, name: string, member: Room['members'][0]): Room {
  return {
    code, name, rev: 1, createdAt: Date.now(), members: [member],
    coins: START_COINS, owned: [], night: false,
    items: {}, order: [],
    shelf: Array(SLOTS).fill(null), wall: Array(SLOTS).fill(null),
  };
}

/** Throws Error with a friendly message on invalid moves. Mutates a copy. */
export function applyAction(prev: Room, a: Action, memberId: string): Room {
  const r: Room = structuredClone(prev);

  switch (a.t) {
    case 'buy': {
      const f = FURNITURE.find((x) => x.id === a.id);
      if (!f) throw new Error('No such furniture');
      if (r.owned.includes(f.id)) throw new Error('Already in the room');
      if (r.coins < f.price) throw new Error(`Need ${f.price - r.coins} more stamps — add albums to earn them!`);
      r.coins -= f.price;
      r.owned.push(f.id);
      break;
    }
    case 'add': {
      if (r.items[a.item.id]) break;
      r.items[a.item.id] = { ...a.item, addedBy: memberId, addedAt: Date.now() };
      r.order.unshift(a.item.id);
      r.coins += COINS_PER_ALBUM;
      const s = r.owned.includes('shelf') ? r.shelf.indexOf(null) : -1;
      const w = r.wall.indexOf(null);
      if (s >= 0) r.shelf[s] = a.item.id;
      else if (w >= 0) r.wall[w] = a.item.id;
      break;
    }
    case 'remove': {
      strip(r, a.id);
      delete r.items[a.id];
      r.order = r.order.filter((x) => x !== a.id);
      break;
    }
    case 'place': {
      if (!r.items[a.id]) throw new Error('Missing item');
      if (a.zone === 'shelf' && !r.owned.includes('shelf')) throw new Error('Buy a shelf first 🪵');
      if (a.index < 0 || a.index >= SLOTS) throw new Error('Bad slot');
      const from = locate(r, a.id);
      const occupant = r[a.zone][a.index];
      strip(r, a.id);
      r[a.zone][a.index] = a.id;
      if (occupant && occupant !== a.id) {
        if (from.zone === 'crate') strip(r, occupant);
        else r[from.zone][from.index] = occupant;   // swap
      }
      break;
    }
    case 'unplace': {
      strip(r, a.id);
      break;
    }
    case 'reorder': {
      const rest = r.order.filter((x) => x !== a.id);
      const at = a.beforeId ? rest.indexOf(a.beforeId) : -1;
      r.order = at < 0 ? [...rest, a.id] : [...rest.slice(0, at), a.id, ...rest.slice(at)];
      break;
    }
    case 'patch': {
      if (!r.items[a.id]) throw new Error('Missing item');
      r.items[a.id] = { ...r.items[a.id], ...a.patch };
      break;
    }
    case 'tilt': {
      const steps = [0, -5, 4, -2, 6];
      const cur = r.items[a.id]?.tilt ?? 0;
      if (r.items[a.id]) r.items[a.id].tilt = steps[(steps.indexOf(cur) + 1) % steps.length];
      break;
    }
    case 'shuffle': {
      const pool = [...r.order].sort(() => Math.random() - 0.5);
      if (r.owned.includes('shelf')) r.shelf = Array.from({ length: SLOTS }, (_, i) => pool[i] ?? null);
      const rest = pool.slice(r.owned.includes('shelf') ? SLOTS : 0);
      r.wall = Array.from({ length: SLOTS }, (_, i) => rest[i] ?? null);
      break;
    }
    case 'night': r.night = a.value; break;
    case 'rename': r.name = a.name.slice(0, 40) || 'Our Room'; break;
  }
  r.rev = prev.rev + 1;
  return r;
}
