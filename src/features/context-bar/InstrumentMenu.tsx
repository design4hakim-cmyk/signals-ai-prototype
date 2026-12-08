import { useState } from 'react';
import { MenuSurface } from '@/components/ui/Popover';
import { instruments } from '@/mock/instruments';

/* The instrument list with search (K03). Used in the context bar and above the chart. */

export function InstrumentMenu({ value, onPick }: { value: string; onPick: (i: (typeof instruments)[number]['id']) => void }) {
  const [query, setQuery] = useState('');
  const list = instruments.filter((i) => i.id.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <MenuSurface width={300} label="Instrument">
      <input
        autoFocus
        aria-label="Search instruments"
        placeholder="Search instrument"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && list[0] && onPick(list[0].id)}
        className="mx-1 mt-0.5 mb-1.5 h-8 rounded-segment-item border border-border-control px-2.5 font-sans text-chip outline-none focus:border-brand"
      />
      {list.map((i) => {
        const on = i.id === value;
        return (
          <button
            key={i.id}
            type="button"
            role="option"
            aria-selected={on}
            onClick={() => onPick(i.id)}
            className={`flex h-[34px] items-center justify-between rounded-segment-item px-2.5 text-body ${
              on ? 'bg-brand-tint font-semibold' : 'hover:bg-surface-hover'
            }`}
          >
            {i.id}
            <span className="text-hint font-normal text-text-subtle">{i.kind}</span>
          </button>
        );
      })}
      {list.length === 0 && (
        <p className="m-0 px-2.5 py-3 text-chip text-text-muted">No instrument matches "{query}"</p>
      )}
    </MenuSurface>
  );
}
