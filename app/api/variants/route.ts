import { NextResponse } from 'next/server';
import type { Pattern, Variant } from '@/lib/types';

const COLORS: [string, string][] = [
  ['hot pink', '#e0518a'], ['pink', '#e79bb0'], ['red', '#b8332f'], ['maroon', '#6d2b34'],
  ['orange', '#dd7a35'], ['gold', '#cfa53f'], ['yellow', '#e8c34a'], ['cream', '#efe3c8'],
  ['white', '#f2efe6'], ['olive', '#6f7a3c'], ['green', '#4f7d52'], ['teal', '#2f7f7a'],
  ['light blue', '#9fc6e0'], ['blue', '#3f6fa8'], ['navy', '#24365c'], ['lavender', '#b9a5dd'],
  ['purple', '#7a5aa8'], ['brown', '#6b4a33'], ['silver', '#c9ccd2'], ['grey', '#8d8d90'],
  ['gray', '#8d8d90'], ['clear', '#dbe6ea'], ['transparent', '#dbe6ea'], ['black', '#17151a'],
];

function guess(text: string) {
  const t = text.toLowerCase();
  const hit = COLORS.find(([k]) => t.includes(k));
  let pattern: Pattern = 'solid';
  if (/picture\s*disc|shaped/.test(t)) pattern = 'picture';
  else if (/splatter|splash/.test(t)) pattern = 'splatter';
  else if (/marble|marbled|swirl|galaxy/.test(t)) pattern = 'marble';
  else if (/clear|transparent|translucent/.test(t)) pattern = 'clear';
  return {
    color: hit?.[1] ?? (pattern === 'clear' ? '#dbe6ea' : '#17151a'),
    colorName: hit?.[0] ?? (pattern === 'clear' ? 'clear' : 'black'),
    pattern,
  };
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const token = process.env.DISCOGS_TOKEN;
  const album = sp.get('album') ?? '', artist = sp.get('artist') ?? '';
  if (!token) return NextResponse.json({ variants: [], reason: 'no-token' });

  try {
    const u = new URL('https://api.discogs.com/database/search');
    u.searchParams.set('release_title', album);
    if (artist) u.searchParams.set('artist', artist);
    u.searchParams.set('type', 'release');
    u.searchParams.set('per_page', '25');
    const res = await fetch(u, {
      headers: { Authorization: `Discogs token=${token}`, 'User-Agent': 'VinylShelf/1.0' },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return NextResponse.json({ variants: [], reason: 'discogs-error' });
    const data = await res.json();

    const variants: Variant[] = (data.results ?? []).flatMap((r: any) => {
      const fmts: string[] = r.format ?? [];
      const text = fmts.join(' ');
      const isCd = fmts.includes('CD') || fmts.includes('CDr');
      const isVinyl = fmts.includes('Vinyl') || fmts.includes('LP');
      if (!isCd && !isVinyl) return [];
      const size: 7 | 10 | 12 = /7"|7 inch/i.test(text) ? 7 : /10"/.test(text) ? 10 : 12;
      const discs = Math.max(1, fmts.filter((f) => f === 'Vinyl' || f === 'CD').length,
        Number(text.match(/(\d)x(?:LP|CD)/i)?.[1] ?? 1));
      const g = guess(text);
      const extra = fmts.filter((f) => !['Vinyl', 'CD', 'LP', 'Album', 'Reissue', 'Stereo', 'Mono'].includes(f)).slice(0, 3);
      return [{
        id: r.id,
        label: `${isCd ? 'CD' : `${size}" ${discs > 1 ? `${discs}×LP` : 'LP'}`}${extra.length ? ' · ' + extra.join(', ') : ''}${r.year ? ` · ${r.year}` : ''}${r.country ? ` · ${r.country}` : ''}`.slice(0, 90),
        format: isCd ? 'cd' : 'vinyl',
        size, discs, ...g,
      }];
    });

    const uniq = variants.filter((v, i, arr) => arr.findIndex((x) => x.label === v.label) === i).slice(0, 10);
    return NextResponse.json({ variants: uniq });
  } catch {
    return NextResponse.json({ variants: [], reason: 'discogs-error' });
  }
}
