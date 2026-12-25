import 'server-only';
import { get, put } from '@vercel/blob';
import type { Room } from './types';

const path = (code: string) => `rooms/${code.toUpperCase()}.json`;

export async function readRoom(code: string): Promise<Room | null> {
  const pathname = path(code);
  const stored = await get(pathname, { access: 'private', useCache: false });
  if (!stored || stored.statusCode !== 200) return null;
  return (await new Response(stored.stream).json()) as Room;
}

export async function writeRoom(room: Room) {
  await put(path(room.code), JSON.stringify(room), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

export async function readPrivateBlob(pathname: string) {
  return get(pathname, { access: 'private' });
}

export const publicRoom = (room: Room): Room => ({
  ...room,
  members: room.members.map(({ token, ...member }) => member),
});

const WORDS = ['FERN', 'MOSS', 'COZY', 'PLUM', 'AMBER', 'CLOVER', 'MAPLE', 'DUSK', 'PEACH', 'WREN'];
export const makeCode = () =>
  `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
