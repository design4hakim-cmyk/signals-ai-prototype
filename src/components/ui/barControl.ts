/*
  One scale for the bars around the canvas (top nav, context bar, bottom bar), taken from the
  Copilot panel so the whole frame reads as one product: 28px controls · the shared sharp corners (tokens.css) ·
  12.5 text (medium) · tertiary labels · 16px icons in secondary grey · our own focus ring.
  Use these instead of writing sizes in a bar.
*/

const focus = 'outline-none focus-visible:shadow-focus-ring';
const inset = 'outline-none focus-visible:shadow-focus-inset';

export const bar = {
  /** outlined blue: Save, Trade, Update chart (Trade adds its own colours) */
  button: `flex h-control-xs shrink-0 items-center gap-1.5 rounded-chip border px-3 text-chip font-medium whitespace-nowrap ${focus}`,
  outlined: 'border-brand bg-surface text-brand hover:bg-brand-tint',
  /** 28px square icon button */
  icon: `flex size-control-xs shrink-0 items-center justify-center rounded-chip text-text-secondary ${focus}`,
  /** grey track with a white pill on the chosen tab */
  track: 'flex h-control-xs rounded-segment-item bg-surface-selected p-0.5',
  tab: `flex h-6 items-center gap-1.5 rounded-tag text-chip font-medium whitespace-nowrap ${focus}`,
  /** bordered group: 26px cells inside a 1px edge = 28px */
  group: 'flex items-center rounded-chip border bg-surface',
  cell: `flex h-[26px] items-center gap-1.5 px-2.5 text-chip whitespace-nowrap ${inset}`,
  cellFirst: 'rounded-l-tag',
  cellLast: 'rounded-r-tag',
  label: 'text-chip text-text-tertiary',
  value: 'font-medium text-text-primary',
};
