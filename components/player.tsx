'use client';
import { useEffect, useRef, useState } from 'react';
import type { Item, Track } from '@/lib/types';
import { Disc, Modal } from './ui';

export function Player({ item, roomCode, kind, onClose, notify }: {
  item: Item; roomCode: string; kind: 'vinyl' | 'cd'; onClose: () => void; notify: (m: string) => void;
}) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch(`/api/album/${item.albumId}`).then((r) => r.json()).then((d) => setTracks(d.tracks ?? []));
  }, [item.albumId]);

  const full = !!item.audioUrl;
  const src = full ? `/api/audio?code=${encodeURIComponent(roomCode)}&item=${encodeURIComponent(item.id)}` : tracks[idx]?.preview;
  const label = full ? (item.audioName ?? 'your upload') : tracks[idx]?.name ?? 'loading…';

  useEffect(() => {
    const el = audio.current;
    if (!el || !src) return;
    el.src = src;
    el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [src]);

  const toggle = () => {
    const el = audio.current; if (!el) return;
    if (el.paused) { el.play(); setPlaying(true); } else { el.pause(); setPlaying(false); }
  };

  const next = () => setIdx((i) => Math.min(tracks.length - 1, i + 1));
  const prev = () => setIdx((i) => Math.max(0, i - 1));

  return (
    <Modal onClose={onClose} wide>
      <div className={`player-stage ${kind}`}>
        <button className="icon close" onClick={onClose}>✕</button>

        {kind === 'vinyl' ? (
          <div className="tt">
            <div className="tt-body">
              <div className="platter">
                <div className="slipmat" />
                <Disc item={item} size={330} spin={playing} />
              </div>
              <div className={`tonearm ${playing ? 'down' : ''}`}><span className="pivot" /><span className="wand" /><span className="head" /></div>
              <span className="tt-badge">33⅓</span>
              <span className="tt-brand">vinyl shelf · audio-technica-ish</span>
            </div>
          </div>
        ) : (
          <div className="cdp-top">
            <div className="cdp-window"><Disc item={item} size={250} spin={playing} /></div>
            <div className="lcd">
              <span className="lcd-track">{String(idx + 1).padStart(2, '0')}</span>
              <span className="lcd-name">{label}</span>
              <span className="lcd-time">{fmt(pos)} / {fmt(dur)}</span>
            </div>
          </div>
        )}

        <div className="player-side">
          <img className="now-cover" src={item.cover} alt="" />
          <h3>{item.title}</h3>
          <p className="muted">{item.artist}{item.year && ` · ${item.year}`}</p>
          <p className="variant-tag">
            <i className="dot" style={{ background: item.color }} />
            {item.format === 'cd' ? 'CD' : `${item.size}" · ${item.discs > 1 ? `${item.discs}×LP · ` : ''}${item.colorName} ${item.pattern !== 'solid' ? item.pattern : ''}`}
          </p>

          <p className="now-track">{playing ? '▶' : '❚❚'} {label}</p>
          <div className="bar" onClick={(e) => {
            const el = audio.current; if (!el || !dur) return;
            el.currentTime = ((e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.offsetWidth) * dur;
          }}><span style={{ width: `${dur ? (pos / dur) * 100 : 0}%` }} /></div>

          <div className="controls">
            {!full && <button className="icon" onClick={prev} disabled={idx === 0}>⏮</button>}
            <button className="btn primary" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
            {!full && <button className="icon" onClick={next} disabled={idx >= tracks.length - 1}>⏭</button>}
          </div>

          <p className="muted tiny">{full ? '♪ playing your uploaded file, full length' : '30-second previews courtesy of Apple. Full album:'}</p>
          <div className="links">
            <a href={item.spotifyUrl} target="_blank" rel="noreferrer">Open in Spotify ↗</a>
            {item.appleUrl && <a href={item.appleUrl} target="_blank" rel="noreferrer">Apple Music ↗</a>}
          </div>

          {!full && tracks.length > 0 && (
            <div className="tracks">
              {tracks.map((t, i) => (
                <button key={`${t.disc}-${t.n}`} className={`track ${i === idx ? 'on' : ''}`} onClick={() => setIdx(i)} disabled={!t.preview}>
                  <span>{t.n}</span><span className="t-name">{t.name}</span>{!t.preview && <span className="muted">–</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <audio ref={audio} onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onEnded={() => (full ? setPlaying(false) : next())}
          onError={() => src && notify('That preview would not load — try another track')} />
      </div>
    </Modal>
  );
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
