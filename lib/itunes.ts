import type { AlbumResult, Track } from './types';

const API = 'https://itunes.apple.com';

export const art = (url: string, size = 600) =>
  url ? url.replace(/\/\d+x\d+bb\.(jpg|png)/, `/${size}x${size}bb.$1`) : '';

export async function searchAlbums(term: string): Promise<AlbumResult[]> {
  const u = `${API}/search?term=${encodeURIComponent(term)}&entity=album&limit=30`;
  const res = await fetch(u, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Apple search is having a moment');
  const data = await res.json();
  const seen = new Set<string>();
  return (data.results ?? [])
    .filter((r: any) => r.collectionId && !seen.has(String(r.collectionId)) && seen.add(String(r.collectionId)))
    .map((r: any) => ({
      albumId: String(r.collectionId),
      title: r.collectionName ?? 'Unknown',
      artist: r.artistName ?? 'Unknown artist',
      year: (r.releaseDate ?? '').slice(0, 4),
      cover: art(r.artworkUrl100, 1000),
      thumb: art(r.artworkUrl100, 300),
      tracks: r.trackCount ?? 0,
      appleUrl: r.collectionViewUrl,
    }));
}

export async function albumTracks(albumId: string): Promise<Track[]> {
  const u = `${API}/lookup?id=${albumId}&entity=song&limit=200`;
  const res = await fetch(u, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error('Could not load tracks');
  const data = await res.json();
  return (data.results ?? [])
    .filter((r: any) => r.wrapperType === 'track')
    .map((r: any) => ({
      n: r.trackNumber ?? 1,
      disc: r.discNumber ?? 1,
      name: r.trackName ?? 'Track',
      preview: r.previewUrl,
      ms: r.trackTimeMillis ?? 0,
    }));
}

export const spotifySearch = (artist: string, album: string) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${album}`)}`;
