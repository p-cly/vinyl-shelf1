import { NextResponse } from 'next/server';
import { publicRoom, readRoom, writeRoom } from '@/lib/store';
import { applyAction } from '@/lib/state';
import type { Action, Room } from '@/lib/types';

export async function POST(req: Request) {
  const code = req.headers.get('x-vs-code') ?? '';
  const token = req.headers.get('x-vs-token') ?? '';
  let room: Room | null;
  try {
    room = await readRoom(code);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load the room' },
      { status: 502 },
    );
  }
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  const me = room.members.find((m) => m.token === token);
  if (!me) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

  let action: Action;
  try {
    action = (await req.json()) as Action;
  } catch {
    return NextResponse.json({ error: 'Invalid request body', room: publicRoom(room) }, { status: 400 });
  }

  let next: Room;
  try {
    next = applyAction(room, action, me.id);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid room action', room: publicRoom(room) },
      { status: 400 },
    );
  }
  try {
    await writeRoom(next);
    return NextResponse.json({ room: publicRoom(next) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not save the room', room: publicRoom(room) },
      { status: 502 },
    );
  }
}
