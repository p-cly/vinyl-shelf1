import { NextResponse } from 'next/server';
import { albumTracks } from '@/lib/itunes';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return NextResponse.json({ tracks: await albumTracks(id) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? 'Lookup failed', tracks: [] }, { status: 502 });
  }
}
