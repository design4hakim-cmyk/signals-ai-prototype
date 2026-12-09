import { useState, type ReactNode } from 'react';
import { bar } from '@/components/ui/barControl';
import { ChevronDownIcon } from '@/components/ui/icons';
import { MenuSurface, Popover } from '@/components/ui/Popover';
import { shortLabel } from '@/lib/describeChartData';
import { timeframes } from '@/mock/instruments';
import { useWorkspace } from '@/store/workspace';
import { ChartDataDialog } from './ChartDataDialog';
import { InstrumentMenu } from './InstrumentMenu';

/*
  Context bar (K01): one grouped control —
  Instrument NIFTY ⌄ | Chart Spot ⌄ | Timeframe 15m ⌄
  Only one menu is open at a time; the group border darkens while open.
*/

type Menu = 'instrument' | 'chart' | 'timeframe' | null;

export function ContextBar() {
  const { instrument, chartData, timeframe, setInstrument, setTimeframe } = useWorkspace();
  const [open, setOpen] = useState<Menu>(null);
  const close = () => setOpen(null);
  const toggle = (m: Menu) => setOpen((cur) => (cur === m ? null : m));

  return (
    <div className="relative z-10 flex h-contextbar shrink-0 items-center gap-2.5 border-b border-border-divider px-4">
      <div
        className={`${bar.group} ${
          open ? 'border-border-strong' : 'border-border-control'
        }`}
      >
        {/* Instrument (K03) */}
        <Popover
          open={open === 'instrument'}
          onClose={close}
          trigger={
            <Trigger label="Instrument" value={instrument} active={open === 'instrument'} onClick={() => toggle('instrument')} first />
          }
        >
          <InstrumentMenu
            value={instrument}
            onPick={(i) => {
              setInstrument(i);
              close();
            }}
          />
        </Popover>

        {/* Chart data (K02, K06–K10) — wide dialog with Apply / Cancel */}
        <Popover
          open={open === 'chart'}
          onClose={close}
          trigger={
            <Trigger label="Chart" value={shortLabel(chartData)} active={open === 'chart'} onClick={() => toggle('chart')} />
          }
        >
          <ChartDataDialog onClose={close} />
        </Popover>

        {/* Timeframe (K04) — quick grid */}
        <Popover
          open={open === 'timeframe'}
          onClose={close}
          trigger={
            <Trigger label="Timeframe" value={timeframe} active={open === 'timeframe'} onClick={() => toggle('timeframe')} last />
          }
        >
          <MenuSurface width={230} label="Timeframe">
            <div className="grid grid-cols-4 gap-1 p-1">
              {timeframes.map((tf) => {
                const on = tf === timeframe;
                return (
                  <button
                    key={tf}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => {
                      setTimeframe(tf);
                      close();
                    }}
                    className={`h-8 rounded-segment-item border text-chip ${
                      on
                        ? 'border-brand bg-brand-tint font-semibold text-brand-text'
                        : 'border-border-control bg-surface font-medium hover:bg-surface-hover'
                    }`}
                  >
                    {tf}
                  </button>
                );
              })}
            </div>
          </MenuSurface>
        </Popover>
      </div>
    </div>
  );
}

function Trigger({
  label,
  value,
  active,
  onClick,
  first,
  last,
}: {
  label: string;
  value: ReactNode;
  active: boolean;
  onClick: () => void;
  first?: boolean;
  last?: boolean;
}) {
  return (
    <button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={active}
      aria-label={`${label}: ${value}`}
      onClick={onClick}
      className={`${bar.cell} ${first ? bar.cellFirst : 'border-l border-border-control'} ${last ? bar.cellLast : ''} ${
        active ? 'bg-brand-tint' : 'hover:bg-surface-hover'
      }`}
    >
      <span className={bar.label}>{label}</span>
      <span className={bar.value}>{value}</span>
      <span className={`text-text-subtle transition-transform ${active ? 'rotate-180' : ''}`}>
        <ChevronDownIcon size={11} />
      </span>
    </button>
  );
}
