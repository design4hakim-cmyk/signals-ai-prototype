import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

/*
  A row that scrolls sideways, without the browser's thick scroll bar.
  • The side with more to see fades out.
  • A short, light marker under the row shows where you are. It appears on hover
    or keyboard focus, never covers the content, and can be dragged.
*/

const MARKER = 24;
const FADE = 24;

export function ScrollRow({ label, children, className = '', markerClass = '-bottom-1.5' }: { label?: string; children: ReactNode; /** the row of items */ className?: string; /** where the marker sits */ markerClass?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ left: 0, max: 0, width: 0 });
  const [dragging, setDragging] = useState(false);

  const measure = () => {
    const el = scroller.current;
    if (el) setView({ left: el.scrollLeft, max: el.scrollWidth - el.clientWidth, width: el.clientWidth });
  };
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    ro.observe(scroller.current!);
    ro.observe(content.current!);
    return () => ro.disconnect();
  }, []);

  const more = view.max > 1;
  const track = Math.max(1, view.width - MARKER);
  const at = more ? Math.min(1, Math.max(0, view.left / view.max)) : 0;
  const fade = `linear-gradient(to right, transparent, black ${view.left > 1 ? FADE : 0}px, black calc(100% - ${view.max - view.left > 1 ? FADE : 0}px), transparent)`;

  const start = (e: PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const drag = (e: PointerEvent) => {
    if (dragging && scroller.current) scroller.current.scrollLeft += (e.movementX / track) * view.max;
  };
  const stop = () => setDragging(false);

  return (
    <div className="group/scroll relative min-w-0">
      <div ref={scroller} role={label ? 'group' : undefined} aria-label={label} onScroll={measure} className="no-scrollbar overflow-x-auto overscroll-x-contain" style={more ? { maskImage: fade } : undefined}>
        <div ref={content} className={`flex w-max ${className}`}>{children}</div>
      </div>
      {more && (
        <span
          aria-hidden="true"
          onPointerDown={start}
          onPointerMove={drag}
          onPointerUp={stop}
          onPointerCancel={stop}
          style={{ width: MARKER, transform: `translateX(${at * track}px)` }}
          // the click area is taller than the marker looks
          className={`absolute left-0 h-[3px] touch-none rounded-full bg-scrollbar transition-opacity duration-150 before:absolute before:-inset-x-1 before:-top-0.5 before:-bottom-2 group-focus-within/scroll:opacity-100 group-hover/scroll:opacity-100 ${dragging ? '' : 'opacity-0'} ${markerClass}`}
        />
      )}
    </div>
  );
}
