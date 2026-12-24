'use client';
import { useDroppable } from '@dnd-kit/core';
import type { Item, Room } from '@/lib/types';
import { SLOTS, crateItems } from '@/lib/state';
import { Cover, Slot, Spine } from './ui';

function Deck({ kind, owned, onOpen, held }: { kind: 'vinyl' | 'cd'; owned: boolean; onOpen: () => void; held: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: `player:${kind}` });
  if (!owned) return <div className={`deck ghost ${kind}`} title="Buy it in the furniture store">{kind === 'vinyl' ? '🎚️' : '💿'}</div>;
  return (
    <div ref={setNodeRef} className={`deck ${kind} ${isOver ? 'over' : ''} ${held ? 'armed' : ''}`} onClick={onOpen}>
      {kind === 'vinyl' ? (
        <><span className="platter-mini" /><span className="arm-mini" /><span className="deck-tag">turntable</span></>
      ) : (
        <><span className="cd-slot" /><span className="cd-led" /><span className="deck-tag">cd player</span></>
      )}
    </div>
  );
}

export function Scene({
  room, held, onPick, onSlot, onOpenPlayer,
}: {
  room: Room; held: string | null;
  onPick: (id: string) => void;
  onSlot: (zone: 'shelf' | 'wall', i: number) => void;
  onOpenPlayer: (kind: 'vinyl' | 'cd') => void;
}) {
  const has = (id: string) => room.owned.includes(id);
  const bin = crateItems(room);
  const { setNodeRef: binRef, isOver: binOver } = useDroppable({ id: 'crate' });

  return (
    <div className={`scene ${room.night ? 'night' : ''}`}>
      <div className="wall-bg" />
      <div className="floor" />
      <div className="window"><span className="sky" /><span className="mullion v" /><span className="mullion h" /><span className="curtain l" /><span className="curtain r" /></div>
      {has('lights') && <div className="lights">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.3}s` }} />)}</div>}

      <div className="wall-grid">
        {Array.from({ length: SLOTS }, (_, i) => (
          <div key={i} onClick={() => onSlot('wall', i)}>
            <Slot zone="wall" index={i} item={room.wall[i] ? room.items[room.wall[i]!] : undefined} onPick={onPick} held={held} />
          </div>
        ))}
      </div>

      {has('shelf') ? (
        <div className="shelf">
          <div className="shelf-face">
            {Array.from({ length: SLOTS }, (_, i) => (
              <div key={i} onClick={() => onSlot('shelf', i)}>
                <Slot zone="shelf" index={i} item={room.shelf[i] ? room.items[room.shelf[i]!] : undefined} onPick={onPick} held={held} />
              </div>
            ))}
          </div>
          <div className="ledge" />
          <div ref={binRef} className={`bin ${binOver ? 'over' : ''}`}>
            {bin.length === 0
              ? <span className="bin-empty">drag covers here to file them sideways</span>
              : bin.map((id) => <Spine key={id} item={room.items[id]} onPick={onPick} />)}
          </div>
          <div className="ledge bottom" />
          {bin.length > 0 && <span className="bin-count">{bin.length} filed</span>}
        </div>
      ) : (
        <div ref={binRef} className={`floor-crate ${binOver ? 'over' : ''}`}>
          {bin.map((id) => <Spine key={id} item={room.items[id]} onPick={onPick} />)}
          <span className="crate-tag">{bin.length ? `${bin.length} in the crate` : 'buy a shelf 🪵'}</span>
        </div>
      )}

      <div className="sideboard">
        <Deck kind="vinyl" owned={has('turntable')} held={held} onOpen={() => onOpenPlayer('vinyl')} />
        <Deck kind="cd" owned={has('cdplayer')} held={held} onOpen={() => onOpenPlayer('cd')} />
        <div className="board-top" /><div className="board-body" />
      </div>

      {has('rug') && <div className="rug" />}
      {has('plant') && <div className="plant">🪴</div>}
      {has('lamp') && <div className="lamp"><span className="shade" /><span className="glow" /><span className="stand" /></div>}
      {has('cat') && <div className="cat">🐈</div>}
    </div>
  );
}

export function DragPreview({ item }: { item: Item }) {
  return <div className="drag-preview"><Cover item={item} flat /></div>;
}
