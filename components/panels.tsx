'use client';
import { useEffect, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { upload } from '@vercel/blob/client';
import type { AlbumResult, Action, Item, Pattern, Room, Session, Variant } from '@/lib/types';
import { COINS_PER_ALBUM, FURNITURE, crateItems, sleeveScale, uid } from '@/lib/state';
import { spotifySearch } from '@/lib/itunes';
import { Cover } from './ui';

const PALETTE: [string, string][] = [
  ['black', '#17151a'], ['white', '#f2efe6'], ['clear', '#dbe6ea'], ['red', '#b8332f'],
  ['pink', '#e79bb0'], ['hot pink', '#e0518a'], ['orange', '#dd7a35'], ['gold', '#cfa53f'],
  ['yellow', '#e8c34a'], ['cream', '#efe3c8'], ['green', '#4f7d52'], ['teal', '#2f7f7a'],
  ['blue', '#3f6fa8'], ['lavender', '#b9a5dd'], ['purple', '#7a5aa8'], ['marble-ish grey', '#8d8d90'],
];
const PATTERNS: Pattern[] = ['solid', 'clear', 'splatter', 'marble', 'picture'];

export function VinylStore({ mutate, onClose, notify }: { mutate: (a: Action) => void; onClose: () => void; notify: (m: string) => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<AlbumResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<AlbumResult | null>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [format, setFormat] = useState<'vinyl' | 'cd'>('vinyl');
  const [size, setSize] = useState<7 | 10 | 12>(12);
  const [discs, setDiscs] = useState(1);
  const [color, setColor] = useState('#17151a');
  const [colorName, setColorName] = useState('black');
  const [pattern, setPattern] = useState<Pattern>('solid');
  const [variant, setVariant] = useState('Standard LP');

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const d = await r.json();
        setResults(d.results ?? []);
        if (d.error) notify(d.error);
      } finally { setLoading(false); }
    }, 400);
    return () => clearTimeout(t);
  }, [q, notify]);

  async function choose(a: AlbumResult) {
    setPicked(a); setVariants([]);
    try {
      const r = await fetch(`/api/variants?album=${encodeURIComponent(a.title)}&artist=${encodeURIComponent(a.artist)}`);
      const d = await r.json();
      setVariants(d.variants ?? []);
    } catch {}
  }

  function applyVariant(v: Variant) {
    setFormat(v.format); setSize(v.size); setDiscs(v.discs);
    setColor(v.color); setColorName(v.colorName); setPattern(v.pattern); setVariant(v.label);
  }

  function add() {
    if (!picked) return;
    const item: Item = {
      id: uid(), albumId: picked.albumId, format,
      title: picked.title, artist: picked.artist, year: picked.year,
      cover: picked.cover, thumb: picked.thumb,
      size, discs, color, colorName, pattern, variant, tilt: 0,
      appleUrl: picked.appleUrl, spotifyUrl: spotifySearch(picked.artist, picked.title),
      addedBy: '', addedAt: Date.now(),
    };
    mutate({ t: 'add', item });
    notify(`Shelved “${picked.title}” · +${COINS_PER_ALBUM} stamps`);
    setPicked(null); setQ(''); setResults([]);
  }

  if (picked) return (
    <div className="panel-body">
      <button className="btn ghost" onClick={() => setPicked(null)}>← back to results</button>
      <div className="picked">
        <img src={picked.cover} alt="" />
        <div><h3>{picked.title}</h3><p className="muted">{picked.artist}{picked.year && ` · ${picked.year}`}</p></div>
      </div>

      <div className="seg">
        <button className={format === 'vinyl' ? 'on' : ''} onClick={() => setFormat('vinyl')}>🖤 Vinyl</button>
        <button className={format === 'cd' ? 'on' : ''} onClick={() => setFormat('cd')}>💿 CD</button>
      </div>

      {variants.length > 0 && (
        <label className="field">Real pressings (Discogs)
          <select onChange={(e) => { const v = variants[+e.target.value]; if (v) applyVariant(v); }} defaultValue="">
            <option value="" disabled>pick a pressing…</option>
            {variants.map((v, i) => <option key={v.id} value={i}>{v.label}</option>)}
          </select>
        </label>
      )}

      {format === 'vinyl' && (
        <>
          <label className="field">Size
            <div className="seg small">
              {([7, 10, 12] as const).map((s) => (
                <button key={s} className={size === s ? 'on' : ''} onClick={() => setSize(s)}>{s}"</button>
              ))}
            </div>
          </label>
          <label className="field">Discs
            <div className="seg small">
              {[1, 2, 3].map((d) => <button key={d} className={discs === d ? 'on' : ''} onClick={() => setDiscs(d)}>{d}×</button>)}
            </div>
          </label>
        </>
      )}

      <label className="field">Disc colour · <span className="muted">{colorName}</span>
        <div className="swatches">
          {PALETTE.map(([n, hex]) => (
            <button key={n} className={`swatch ${color === hex ? 'on' : ''}`} style={{ background: hex }}
              title={n} onClick={() => { setColor(hex); setColorName(n); }} />
          ))}
        </div>
      </label>

      <label className="field">Finish
        <div className="seg small wrap">
          {PATTERNS.map((p) => <button key={p} className={pattern === p ? 'on' : ''} onClick={() => setPattern(p)}>{p}</button>)}
        </div>
      </label>

      <div className="preview-row">
        <div style={{ width: `${sleeveScale({ format, size } as Item) * 90 + 30}px` }}>
          <img className="mini-sleeve" src={picked.thumb} alt="" />
        </div>
        <p className="muted tiny">Sleeve shown at true relative size. Colour is a best guess from pressing notes — tweak it freely.</p>
      </div>

      <button className="btn primary block" onClick={add}>Add to shelf · +{COINS_PER_ALBUM} 🏷️</button>
      <p className="credit">Catalogue & artwork from Apple iTunes · pressings from Discogs</p>
    </div>
  );

  return (
    <div className="panel-body">
      <input className="input" autoFocus placeholder="search an album or artist…" value={q} onChange={(e) => setQ(e.target.value)} />
      {loading && <p className="muted">flipping through the crates…</p>}
      {!loading && q.length > 1 && results.length === 0 && <p className="muted">nothing found 🥲</p>}
      <div className="grid-results">
        {results.map((r) => (
          <button key={r.albumId} className="result" onClick={() => choose(r)}>
            <img src={r.thumb} alt="" loading="lazy" />
            <span className="r-title">{r.title}</span>
            <span className="r-artist">{r.artist}</span>
          </button>
        ))}
      </div>
      <p className="credit">Search powered by Apple iTunes</p>
    </div>
  );
}

export function FurnitureStore({ room, mutate }: { room: Room; mutate: (a: Action) => void }) {
  return (
    <div className="panel-body">
      <p className="muted">You have <b>{room.coins} 🏷️ stamps</b>. Every album you shelve earns {COINS_PER_ALBUM} more.</p>
      <div className="shop">
        {FURNITURE.map((f) => {
          const owned = room.owned.includes(f.id);
          return (
            <div key={f.id} className={`shop-item ${owned ? 'owned' : ''}`}>
              <span className="shop-emoji">{f.emoji}</span>
              <div className="shop-text"><b>{f.name}</b><span className="muted tiny">{f.blurb}</span></div>
              <button className="btn small" disabled={owned || room.coins < f.price} onClick={() => mutate({ t: 'buy', id: f.id })}>
                {owned ? 'in room ✓' : `${f.price} 🏷️`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InvRow({ item, held, onPick, mutate, session, notify }: {
  item: Item; held: string | null; onPick: (id: string) => void; mutate: (a: Action) => void;
  session: Session; notify: (message: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `inv:${item.id}` });
  const [uploading, setUploading] = useState(false);

  async function attach(file: File) {
    setUploading(true);
    try {
      const blob = await upload(`audio/${item.id}-${file.name}`, file, {
        access: 'private',
        handleUploadUrl: '/api/upload',
        clientPayload: JSON.stringify({ code: session.code, token: session.token }),
      });
      mutate({
        t: 'patch',
        id: item.id,
        patch: { audioPath: blob.pathname, audioUrl: `/api/audio?code=${session.code}&item=${item.id}`, audioName: file.name },
      });
      notify('Audio uploaded');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Audio upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div ref={setNodeRef} className={`inv-item ${isOver ? 'over' : ''} ${held === item.id ? 'held' : ''}`}>
      <button className="inv-cover" onClick={() => onPick(item.id)}><Cover item={item} flat /></button>
      <div className="inv-text">
        <b>{item.title}</b>
        <span className="muted tiny">{item.artist}</span>
        <span className="chips">
          <i>{item.format === 'cd' ? 'CD' : `${item.size}" ${item.discs > 1 ? `${item.discs}×LP` : 'LP'}`}</i>
          <i style={{ background: item.color }} className="dot" />
          <i>{item.colorName}</i>
          {item.audioUrl && <i>♪ full track</i>}
        </span>
      </div>
      <div className="inv-actions">
        <button className="icon" title="rotate" onClick={() => mutate({ t: 'tilt', id: item.id })}>🔄</button>
        <button className="icon" title="file sideways" onClick={() => mutate({ t: 'unplace', id: item.id })}>📥</button>
        <label className="icon" title="upload your own audio">
          {uploading ? '…' : '♪'}
          <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && attach(e.target.files[0])} />
        </label>
        <button className="icon" title="remove" onClick={() => mutate({ t: 'remove', id: item.id })}>🗑️</button>
      </div>
    </div>
  );
}

export function Inventory({ room, mutate, held, onPick, session, notify }: {
  room: Room; mutate: (a: Action) => void; held: string | null; onPick: (id: string) => void;
  session: Session; notify: (message: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'crate' });
  return (
    <div className="panel-body">
      <div className="inv-head">
        <p className="muted tiny">Drag onto a shelf/wall slot, or tap an item then tap a slot. Drop on the player to spin it.</p>
        <button className="btn small" onClick={() => mutate({ t: 'shuffle' })}>🎲 rotate display</button>
      </div>
      <div ref={setNodeRef} className={`inv-list ${isOver ? 'over' : ''}`}>
        {room.order.length === 0 && <p className="muted">Nothing yet — visit the vinyl store 🎶</p>}
        {room.order.map((id) => room.items[id] && (
          <InvRow key={id} item={room.items[id]} held={held} onPick={onPick} mutate={mutate} session={session} notify={notify} />
        ))}
      </div>
      <p className="muted tiny">{crateItems(room).length} filed sideways · {room.shelf.filter(Boolean).length}/8 on shelf · {room.wall.filter(Boolean).length}/8 on wall</p>
    </div>
  );
}
