import { NextResponse } from 'next/server';
import { readPrivateBlob, readRoom } from '@/lib/store';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get('code') ?? '';
  const itemId = params.get('item') ?? '';

  try {
    const room = await readRoom(code);
    const pathname = room?.items[itemId]?.audioPath;
    if (!room || !pathname || !pathname.startsWith(`audio/${itemId}-`)) {
      return NextResponse.json({ error: 'Audio file not found' }, { status: 404 });
    }

    const blob = await readPrivateBlob(pathname);
    if (!blob || blob.statusCode !== 200) {
      return NextResponse.json({ error: 'Audio file not found' }, { status: 404 });
    }
    return new Response(blob.stream, {
      headers: {
        'content-type': blob.blob.contentType,
        'cache-control': 'private, no-cache',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not load audio' },
      { status: 502 },
    );
  }
}
