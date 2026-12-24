'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SESSION_KEY } from '@/lib/useRoom';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roomName, setRoomName] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [existing, setExisting] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) setExisting(JSON.parse(raw).code);
  }, []);

  async function go(op: 'create' | 'join') {
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/room', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op, name, roomName, code }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? 'Hmm, that failed');
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        code: d.room.code, memberId: d.member.id, token: d.member.token, name: d.member.name,
      }));
      router.push('/room');
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <main className="landing">
      <div className="landing-card">
        <div className="landing-disc" />
        <h1>Vinyl Shelf</h1>
        <p className="muted">A cozy room for two, and every record you love.</p>

        {existing && <button className="btn primary block" onClick={() => router.push('/room')}>Return to {existing} →</button>}

        <input className="input" placeholder="your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
        <input className="input" placeholder="name the room (e.g. sunday nook)" value={roomName} onChange={(e) => setRoomName(e.target.value)} maxLength={40} />
        <button className="btn block" disabled={busy || !name.trim()} onClick={() => go('create')}>Start a new room</button>

        <div className="divider"><span>or join your person</span></div>

        <input className="input code" placeholder="MOSS-4F2A" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button className="btn block" disabled={busy || !name.trim() || code.trim().length < 4} onClick={() => go('join')}>Join with invite code</button>

        {err && <p className="err">{err}</p>}
        <p className="credit">Real covers & 30-second previews from Apple iTunes. Rooms hold two people.</p>
      </div>
    </main>
  );
}
