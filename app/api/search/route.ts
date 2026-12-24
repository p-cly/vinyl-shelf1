import { NextResponse } from 'next/server';
import { searchAlbums } from '@/lib/itunes';

export async function GET(req: Request) {
  const term = new URL(req.url).searchParams.get('q')?.trim();
  if (!term) return NextResponse.json({ results: [] });
  try {
    return NextResponse.json({ results: await searchAlbums(term) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? 'Search failed', results: [] }, { status: 502 });
  }
}
