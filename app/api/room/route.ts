import { NextResponse } from 'next/server';
import { makeCode, publicRoom, readRoom, writeRoom } from '@/lib/store';
import { newRoom, uid } from '@/lib/state';

const EMOJI = ['🧸', '🌙'];

export async function GET(req: Request) {
  const code = req.headers.get('x-vs-code') ?? '';
  const token = req.headers.get('x-vs-token') ?? '';
  try {
    const room = await readRoom(code);
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    if (!room.members.some((m) => m.token === token))
      return NextResponse.json({ error: 'Not a member' }, { status: 403 });
    return NextResponse.json({ room: publicRoom(room) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load the room' },
      { status: 502 },
    );
  }
}

export async function POST(req: Request) {
  let body: { op?: string; name?: string; code?: string; roomName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  const { op, name, code, roomName } = body;
  const who = String(name ?? '').trim().slice(0, 20) || 'friend';

  try {
    if (op === 'create') {
      const member = { id: uid(), name: who, emoji: EMOJI[0], token: uid() + uid() };
      const room = newRoom(makeCode(), String(roomName ?? '').trim().slice(0, 40) || `${who}'s nook`, member);
      await writeRoom(room);
      return NextResponse.json({ room: publicRoom(room), member });
    }

    if (op === 'join') {
      const room = await readRoom(String(code ?? '').trim().toUpperCase());
      if (!room) return NextResponse.json({ error: 'No room with that code 🥲' }, { status: 404 });
      const existingMember = room.members.find(
        (member) => member.name.trim().toLocaleLowerCase() === who.toLocaleLowerCase(),
      );
      if (existingMember) {
        return NextResponse.json({ room: publicRoom(room), member: existingMember });
      }
      if (room.members.length >= 2) {
        return NextResponse.json({ error: 'That room already has its two people.' }, { status: 403 });
      }
      const member = { id: uid(), name: who, emoji: EMOJI[room.members.length] ?? EMOJI[1], token: uid() + uid() };
      room.members.push(member);
      room.rev++;
      await writeRoom(room);
      return NextResponse.json({ room: publicRoom(room), member });
    }

    return NextResponse.json({ error: 'Bad op' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not save the room' },
      { status: 502 },
    );
  }
}
