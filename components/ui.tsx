'use client';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { Item } from '@/lib/types';
import { sleeveScale, spineWidth } from '@/lib/state';

export function Modal({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function Cover({ item, flat }: { item: Item; flat?: boolean }) {
  return (
    <div className={`sleeve ${item.format} ${flat ? 'flat' : ''}`} style={{ transform: `rotate(${item.tilt || 0}deg)` }}>
      <img src={item.thumb || item.cover} alt={`${item.title} by ${item.artist}`} loading="lazy" draggable={false} />
      <span className="gloss" />
      {item.format === 'cd' && <span className="jewel" />}
    </div>
  );
}

export function Slot({
  zone, index, item, onPick, held,
}: { zone: 'shelf' | 'wall'; index: number; item?: Item; onPick: (id: string) => void; held: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${zone}:${index}` });
  const { setNodeRef: setDrag, attributes, listeners, isDragging } = useDraggable({
    id: `drag:${zone}:${index}`, data: { itemId: item?.id }, disabled: !item,
  });
  return (
    <div
      ref={setNodeRef}
      className={`slot ${zone} ${isOver ? 'over' : ''} ${held ? 'armed' : ''} ${item ? 'filled' : ''}`}
      onClick={() => item ? onPick(item.id) : undefined}
    >
      {item ? (
        <div
          ref={setDrag} {...listeners} {...attributes}
          className="slot-inner"
          style={{ width: `${sleeveScale(item) * 100}%`, opacity: isDragging ? 0.3 : 1 }}
        >
          <Cover item={item} />
        </div>
      ) : <span className="slot-hint">{index + 1}</span>}
    </div>
  );
}

export function Spine({ item, onPick }: { item: Item; onPick: (id: string) => void }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `spine:${item.id}`, data: { itemId: item.id },
  });
  return (
    <div
      ref={setNodeRef} {...listeners} {...attributes}
      className="spine"
      style={{
        width: spineWidth(item), backgroundImage: `url(${item.thumb})`,
        opacity: isDragging ? 0.3 : 1, height: item.format === 'cd' ? '72%' : item.size === 7 ? '76%' : '96%',
      }}
      title={`${item.artist} — ${item.title}`}
      onClick={() => onPick(item.id)}
    >
      <span>{item.title}</span>
    </div>
  );
}

const SPLAT = (seed: string) => {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 99991;
  const rnd = () => ((h = (h * 1103515245 + 12345) % 2147483648) / 2147483648);
  return Array.from({ length: 26 }, () => ({ x: 8 + rnd() * 84, y: 8 + rnd() * 84, r: 1.5 + rnd() * 6 }));
};

export function Disc({ item, size = 300, spin }: { item: Item; size?: number; spin?: boolean }) {
  const cd = item.format === 'cd';
  return (
    <div
      className={`disc ${cd ? 'cd' : 'vinyl'} p-${item.pattern} ${spin ? 'spin' : ''}`}
      style={{ width: size, height: size, ['--c' as any]: item.color, ['--dur' as any]: cd ? '0.9s' : '1.8s' }}
    >
      {item.pattern === 'picture' && <img className="disc-art" src={item.cover} alt="" />}
      {item.pattern === 'splatter' && (
        <svg className="splat" viewBox="0 0 100 100">
          {SPLAT(item.id).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
        </svg>
      )}
      <div className="grooves" />
      <div className="label"><img src={item.thumb || item.cover} alt="" /></div>
      <div className="hole" />
      {cd && <div className="sheen" />}
    </div>
  );
}
