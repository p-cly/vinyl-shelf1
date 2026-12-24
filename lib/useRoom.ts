'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyAction } from './state';
import type { Action, Room, Session } from './types';

export const SESSION_KEY = 'vs:session';

export function useRoom(notify: (m: string) => void) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [room, setRoom] = useState<Room | null>(null);
  const busy = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      setSession(raw ? (JSON.parse(raw) as Session) : null);
    } catch { setSession(null); }
  }, []);

  const load = useCallback(async (s: Session, quiet = false) => {
    try {
      const res = await fetch('/api/room', {
        headers: { 'x-vs-code': s.code, 'x-vs-token': s.token },
        cache: 'no-store',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 404 || res.status === 403) {
          localStorage.removeItem(SESSION_KEY);
          setSession(null);
        } else if (!quiet) {
          notify(data.error ?? 'Could not load the room');
        }
        return;
      }
      const { room: fresh } = await res.json();
      setRoom((cur) => (quiet && cur && fresh.rev <= cur.rev ? cur : fresh));
    } catch { if (!quiet) notify('Offline — retrying…'); }
  }, [notify]);

  useEffect(() => {
    if (!session) return;
    load(session);
    const t = setInterval(() => { if (busy.current === 0) load(session, true); }, 5000);
    return () => clearInterval(t);
  }, [session, load]);

  const mutate = useCallback(async (a: Action) => {
    if (!session) return;
    let optimistic: Room | null = null;
    setRoom((cur) => {
      if (!cur) return cur;
      try { optimistic = applyAction(cur, a, session.memberId); return optimistic; }
      catch { return cur; }
    });
    busy.current++;
    try {
      const res = await fetch('/api/room/mutate', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-vs-code': session.code, 'x-vs-token': session.token },
        body: JSON.stringify(a),
      });
      const data = await res.json();
      if (data.room) setRoom(data.room);
      if (!res.ok) notify(data.error ?? 'Something went wrong');
    } catch {
      notify('Connection hiccup — resyncing');
      await load(session);
    } finally { busy.current--; }
  }, [session, load, notify]);

  const leave = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null); setRoom(null);
  }, []);

  return { session, room, mutate, leave, refresh: () => session && load(session) };
}
