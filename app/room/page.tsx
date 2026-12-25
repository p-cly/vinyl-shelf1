'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { useRoom } from '@/lib/useRoom';
import { Scene, DragPreview } from '@/components/scene';
import { FurnitureStore, Inventory, VinylStore } from '@/components/panels';
import { Player } from '@/components/player';
import type { Item } from '@/lib/types';

type Panel = 'vinyl' | 'furniture' | 'inventory' | null;

export default function RoomPage() {
  const router = useRouter();
  const [toast, setToast] = useState('');
  const notify = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(''), 2600); }, []);
  const { session, room, mutate, leave } = useRoom(notify);

  const [panel, setPanel] = useState<Panel>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ id: string; kind: 'vinyl' | 'cd' } | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => { if (session === null) router.replace('/'); }, [session, router]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setHeld(null); setPanel(null); } };
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc);
  }, []);

  if (!session || !room) return <div className="loading"><div className="landing-disc" /><p className="muted">warming up the lamp…</p></div>;

  const item = (id?: string | null): Item | undefined => (id ? room.items[id] : undefined);

  function tryPlay(id: string, kind: 'vinyl' | 'cd') {
    const it = item(id); if (!it) return;
    const need = kind === 'vinyl' ? 'turntable' : 'cdplayer';
    if (!room!.owned.includes(need)) return notify(`Buy the ${kind === 'vinyl' ? 'turntable 🎚️' : 'CD player 💿'} first`);
    if (it.format !== kind) return notify(kind === 'vinyl' ? 'That is a CD — try the CD player 💿' : 'That is a record — try the turntable 🎚️');
    setPlaying({ id, kind }); setHeld(null);
  }

  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const id = e.active.data.current?.itemId as string | undefined;
    const over = e.over?.id as string | undefined;
    if (!id || !over) return;
    if (over.startsWith('shelf:')) mutate({ t: 'place', id, zone: 'shelf', index: +over.split(':')[1] });
    else if (over.startsWith('wall:')) mutate({ t: 'place', id, zone: 'wall', index: +over.split(':')[1] });
    else if (over === 'crate') mutate({ t: 'unplace', id });
    else if (over.startsWith('inv:')) mutate({ t: 'reorder', id, beforeId: over.slice(4) });
    else if (over.startsWith('player:')) tryPlay(id, over.split(':')[1] as 'vinyl' | 'cd');
  }

  function onSlot(zone: 'shelf' | 'wall', index: number) {
    if (!held) return;
    mutate({ t: 'place', id: held, zone, index });
    setHeld(null);
  }

  const pick = (id: string) => setHeld((h) => (h === id ? null : id));

  return (
    <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => setDragging(e.active.data.current?.itemId ?? null)} onDragEnd={onDragEnd}>
      <div className={`app ${room.night ? 'night' : ''}`}>
        <header className="topbar">
          <div className="brand"><span className="tiny-disc" /><b>{room.name}</b></div>
          <div className="who">{room.members.map((m) => <span key={m.id} title={m.name}>{m.emoji}</span>)}</div>
          <span className="pill">🏷️ {room.coins}</span>
          <button className="pill" onClick={() => { navigator.clipboard.writeText(room.code); notify('Invite code copied 💌'); }}>
            💌 {room.code}
          </button>
          <div className="spacer" />
          <button className="btn small" onClick={() => setPanel('vinyl')}>🎶 Vinyl store</button>
          <button className="btn small" onClick={() => setPanel('furniture')}>🛋️ Furniture</button>
          <button className="btn small" onClick={() => setPanel('inventory')}>📦 Inventory</button>
          <button className="icon" title="day / night" onClick={() => mutate({ t: 'night', value: !room.night })}>{room.night ? '🌙' : '☀️'}</button>
          <button className="icon" title="leave room" onClick={() => { leave(); router.replace('/'); }}>🚪</button>
        </header>

        <div className="scene-wrap"><Scene room={room} held={held} onPick={pick} onSlot={onSlot}
          onOpenPlayer={(kind) => {
            const candidate = held ?? room.order.find((id) => room.items[id]?.format === kind);
            if (held) return tryPlay(held, kind);
            if (candidate) return tryPlay(candidate, kind);
            notify('Add something in the vinyl store first 🎶');
          }} /></div>

        {held && (
          <div className="held-banner">
            holding <b>{item(held)?.title}</b> — tap a shelf or wall slot, or the player ·
            <button className="link" onClick={() => setHeld(null)}>cancel</button>
          </div>
        )}

        {panel && (
          <aside className="drawer">
            <div className="drawer-head">
              <b>{panel === 'vinyl' ? '🎶 Vinyl store' : panel === 'furniture' ? '🛋️ Furniture store' : '📦 Inventory'}</b>
              <button className="icon" onClick={() => setPanel(null)}>✕</button>
            </div>
            {panel === 'vinyl' && <VinylStore mutate={mutate} onClose={() => setPanel(null)} notify={notify} />}
            {panel === 'furniture' && <FurnitureStore room={room} mutate={mutate} />}
            {panel === 'inventory' && <Inventory room={room} mutate={mutate} held={held} onPick={pick} session={session} notify={notify} />}
          </aside>
        )}

        {playing && item(playing.id) && (
          <Player item={item(playing.id)!} roomCode={session.code} kind={playing.kind} onClose={() => setPlaying(null)} notify={notify} />
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>

      <DragOverlay dropAnimation={null}>{dragging && item(dragging) ? <DragPreview item={item(dragging)!} /> : null}</DragOverlay>
    </DndContext>
  );
}
