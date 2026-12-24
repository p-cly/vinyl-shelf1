import 'server-only';
import { list, put } from '@vercel/blob';
import type { Room } from './types';

const path = (code: string) => `rooms/${code.toUpperCase()}.json`;

export async function readRoom(code: string): Promise<Room | null> {
  const pathname = path(code);
  const { blobs } = await list({ prefix: pathname, limit: 1 });
  const blob = blobs.find((entry) => entry.pathname === pathname);
  if (!blob) return null;

  const response = await fetch(blob.url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Room storage read failed (${response.status}).`);
  return (await response.json()) as Room;
}

export async function writeRoom(room: Room) {
  await put(path(room.code), JSON.stringify(room), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

export const publicRoom = (room: Room): Room => ({
  ...room,
  members: room.members.map(({ token, ...member }) => member),
});

const WORDS = ['FERN', 'MOSS', 'COZY', 'PLUM', 'AMBER', 'CLOVER', 'MAPLE', 'DUSK', 'PEACH', 'WREN'];
export const makeCode = () =>
  `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
