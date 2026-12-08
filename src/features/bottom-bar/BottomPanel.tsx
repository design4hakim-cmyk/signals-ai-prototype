import { useState } from 'react';
import { bar } from '@/components/ui/barControl';
import { ChevronDownIcon } from '@/components/ui/icons';
import { Popover } from '@/components/ui/Popover';
import { InstrumentMenu } from '@/features/context-bar/InstrumentMenu';
import { longLabel } from '@/lib/describeChartData';
import { PriceChart } from '@/features/chart/PriceChart';
import { useUnfinished } from '@/store/canvas';
import { useStrategy } from '@/store/strategy';
import { useWorkspace, type PanelSize } from '@/store/workspace';
import { LimitsGroup } from './LimitPanel';
import { SignalLog } from './SignalLog';
import { useAppliedChart } from './useSignals';

/*
  Bottom bar · one component (K11, K12).
  Chart and Signals are two tabs of one panel. The Signals tab carries the
  entry/exit counts; opening it shows the log. Green = entries, red = exits,
  used only on numbers and markers.

  What pauses the chart: any strategy edit, or a change to chart data, timeframe or period.
  The instrument redraws it at once, from the context bar or from its name above the chart. One way to refresh: the outlined "Update chart" button.
  Three sizes: minimized (just this bar), half (default), full (up to the top nav).
  Full floats over the canvas, so the canvas and its camera stay as they were.

  Limits don't pause it — they filter signals already calculated.
*/

export function BottomPanel() {
  const { candles, signals, applied } = useAppliedChart();
  const { bottomTab, panelSize, pendingChanges, chartStatus, setPanelSize } = useWorkspace();
  const panelOpen = panelSize !== 'min';
  const entry = useStrategy((s) => s.entry);
  const unfinished = useUnfinished();
  const paused = pendingChanges > 0 || chartStatus === 'error' || (!!unfinished && chartStatus !== 'updating');
  // what the chart plots, after the instrument's name
  const caption = `${longLabel(applied.chartData, '').trim()} · ${applied.timeframe} · ${applied.period}`;

  return (
    <>
    {/* the space it takes from the canvas (full floats, so it takes no more than half) */}
    <div aria-hidden="true" className={`shrink-0 transition-[height] duration-200 ease-out motion-reduce:transition-none ${panelOpen ? 'h-[calc(var(--spacing-bottompanel)+var(--spacing-bottombar))]' : 'h-bottombar'}`} />
    <section
      aria-label="Chart and signals"
      className={`absolute inset-x-0 bottom-0 z-20 flex flex-col border-t border-border-divider bg-surface transition-[height] duration-200 ease-out motion-reduce:transition-none ${HEIGHT[panelSize]}`}
    >
      {panelOpen && (
        <div className="relative min-h-0 grow px-4 pt-2.5">
          <div className="flex h-full flex-col">
            {/* stays clear while the chart is faded, so it still looks clickable */}
            {bottomTab === 'chart' && (
              <div className="mb-1.5 flex items-center text-label text-text-tertiary">
                <ChartInstrument />
                <span className="truncate">{caption}</span>
              </div>
            )}
            <div className={`min-h-0 grow transition-opacity ${bottomTab === 'chart' ? 'overflow-hidden rounded-control border border-border-subtle' : ''} ${paused || chartStatus === 'updating' ? 'opacity-45' : ''}`}>
              {bottomTab === 'chart' ? <PriceChart candles={candles} trades={signals?.trades} /> : <SignalLog />}
            </div>
          </div>
          {paused && chartStatus !== 'updating' && (
            <span className="absolute top-1.5 left-1/2 -translate-x-1/2 rounded-chip border border-border-control bg-surface px-2.5 py-1 whitespace-nowrap text-label font-medium text-text-secondary shadow-segment">
              Showing your last update{pendingChanges > 0 && <span className="@max-[620px]:hidden">{` · ${pendingChanges} change${pendingChanges > 1 ? 's' : ''} since`}</span>}
            </span>
          )}
        </div>
      )}

      <div role="toolbar" aria-label="Chart and signals" className="flex h-bottombar shrink-0 items-center gap-2 px-4">
        <Tabs />
        <UpdateChart />
        <span className="flex-1" />
        {signals && signals.skipped > 0 && !paused && (
          <span className="flex items-center gap-1.5 text-chip text-text-tertiary" title="Entries held back by your limits">
            <svg width="9" height="8" viewBox="0 0 10 9" aria-hidden="true">
              <path d="M5 1.2L9.1 8.4H.9z" fill="none" stroke="var(--color-buy-text)" strokeWidth="1.2" />
            </svg>
            {signals.skipped} skipped
          </span>
        )}
        {entry === 'complete' && <LimitsGroup />}
        <SizeSwitch size={panelSize} onPick={setPanelSize} />
      </div>
    </section>
    </>
  );
}

/** The instrument above the chart: the same menu and the same choice as "Instrument" in the context bar. */
function ChartInstrument() {
  const { instrument, setInstrument } = useWorkspace();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Popover
      floating
      open={open}
      onClose={close}
      trigger={
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Chart instrument: ${instrument}`}
          title="Change instrument"
          onClick={() => setOpen((o) => !o)}
          // -my: the hover box is taller than the text line, without pushing the chart down
          className={`-my-1 mr-0.5 -ml-1.5 flex h-6 items-center gap-1 rounded-tag px-1.5 font-medium text-text-primary outline-none focus-visible:shadow-focus-ring ${open ? 'bg-brand-tint' : 'hover:bg-surface-selected'}`}
        >
          {instrument}
          <span className={`text-text-subtle transition-transform ${open ? 'rotate-180' : ''}`}><ChevronDownIcon size={11} /></span>
        </button>
      }
    >
      <InstrumentMenu value={instrument} onPick={(i) => { setInstrument(i); close(); }} />
    </Popover>
  );
}

const HEIGHT: Record<PanelSize, string> = {
  min: 'h-bottombar',
  half: 'h-[calc(var(--spacing-bottompanel)+var(--spacing-bottombar))]',
  // +1px: its top line sits on the top nav's line, so there's only one
  full: 'h-[calc(100%-var(--spacing-topbar)+1px)]',
};

const FRAME = 'M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5z';
const SIZES: { size: PanelSize; label: string; d: string }[] = [
  { size: 'min', label: 'Minimize', d: 'M5 18h14' },
  { size: 'half', label: 'Half height', d: `${FRAME}M3.5 12h17` },
  { size: 'full', label: 'Full height', d: FRAME },
];

/** Minimize · half · full. Thin line icons, like window controls: a line, a split panel, a whole panel. */
function SizeSwitch({ size, onPick }: { size: PanelSize; onPick: (s: PanelSize) => void }) {
  return (
    <div role="radiogroup" aria-label="Panel size" className={`${bar.track} shrink-0`}>
      {SIZES.map((o) => {
        const on = o.size === size;
        return (
          <button
            key={o.size}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            title={o.label}
            onClick={() => onPick(o.size)}
            className={`${bar.tab} w-6 justify-center ${on ? 'bg-surface text-text-secondary shadow-segment' : 'text-text-tertiary hover:text-text-secondary'}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={o.d} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

/** Chart tab + Signals tab (carries the counts). */
function Tabs() {
  const { signals, hasStrategy, noSignals, applied } = useAppliedChart();
  const { bottomTab, setBottomTab, panelSize, pendingChanges, chartStatus, previousCounts } = useWorkspace();
  const panelOpen = panelSize !== 'min';
  const paused = pendingChanges > 0;
  const updating = chartStatus === 'updating';
  const tabCls = (on: boolean) =>
    `${bar.tab} px-[9px] text-text-primary ${
      on ? 'bg-surface shadow-segment' : 'hover:bg-surface/60'
    }`;
  const delta = (now: number, before?: number) =>
    chartStatus === 'updated' && before !== undefined && now !== before ? (
      <span className="rounded-tag bg-surface-selected px-1 text-[11px] font-semibold text-text-secondary">
        {now > before ? '+' : '−'}
        {Math.abs(now - before)}
      </span>
    ) : null;

  return (
    <div role="tablist" className={bar.track}>
      <button type="button" role="tab" aria-selected={panelOpen && bottomTab === 'chart'} aria-label="Chart" onClick={() => setBottomTab('chart')} className={tabCls(panelOpen && bottomTab === 'chart')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" className="text-text-secondary">
          <path d="M3 17l5-6 4 3 6-8 3 3" />
        </svg>
        <span className="@max-[620px]:hidden">Chart</span>
      </button>
      <button type="button" role="tab" aria-selected={panelOpen && bottomTab === 'signals'} aria-label="Signal log" onClick={() => setBottomTab('signals')} className={tabCls(panelOpen && bottomTab === 'signals')}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" className="text-text-secondary">
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </svg>
        {!hasStrategy ? (
          <span className="font-normal text-text-tertiary">Signals · no conditions yet</span>
        ) : noSignals ? (
          <span className="font-normal text-text-tertiary">No entries in {applied.period} · try loosening a condition</span>
        ) : (
          <span className={`flex items-center gap-1.5 ${paused ? 'text-text-tertiary' : ''}`}>
            <svg width="9" height="8" viewBox="0 0 10 9" aria-hidden="true"><path d="M5 0L10 9H0z" fill="currentColor" className={paused ? 'text-text-subtle' : 'text-buy-text'} /></svg>
            <b className={`font-medium ${paused ? '' : 'text-buy-text'}`}>{updating ? '—' : signals?.entries}</b>
            <span className={`@max-[820px]:hidden ${paused ? '' : 'text-buy-text'}`}>Entry</span>
            {delta(signals?.entries ?? 0, previousCounts?.entries)}
            <span className="text-border-radio">·</span>
            <svg width="9" height="8" viewBox="0 0 10 9" aria-hidden="true"><path d="M0 0h10L5 9z" fill="currentColor" className={paused ? 'text-text-subtle' : 'text-sell-text'} /></svg>
            <b className={`font-medium ${paused ? '' : 'text-sell-text'}`}>{updating ? '—' : signals?.exits}</b>
            <span className={`@max-[820px]:hidden ${paused ? '' : 'text-sell-text'}`}>Exit</span>
            {delta(signals?.exits ?? 0, previousCounts?.exits)}
            <span className="font-normal text-text-tertiary @max-[820px]:hidden">in {applied.period}</span>
          </span>
        )}
      </button>
    </div>
  );
}

/** The one way to refresh. Outlined, with how many changes are waiting. */
function UpdateChart() {
  const { signals } = useAppliedChart();
  const { pendingChanges, chartStatus, updateChart } = useWorkspace();
  const unfinished = useUnfinished();
  const counts = { entries: signals?.entries ?? 0, exits: signals?.exits ?? 0 };

  if (chartStatus === 'updating')
    return (
      <span className={`${bar.button} border-brand bg-surface text-brand`}>
        <span className="size-3 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        Updating chart…
      </span>
    );
  if (chartStatus === 'error')
    return (
      <span className="flex items-center gap-2 text-chip text-sell-text">
        Couldn't update the chart
        <button type="button" onClick={() => updateChart(counts)} className={`${bar.button} ${bar.outlined}`}>
          Retry
        </button>
      </span>
    );
  // A half-built condition blocks the update (U02)
  if (unfinished)
    return (
      <span className="flex items-center gap-2.5">
        <button type="button" disabled className={`${bar.button} cursor-not-allowed border-transparent bg-surface-disabled text-text-disabled`}>
          Update chart
        </button>
        <span className={bar.label}>
          Finish {unfinished.side === 'exit' ? 'exit ' : ''}condition {unfinished.number} first
        </span>
      </span>
    );
  if (pendingChanges === 0) return null;
  return (
    <button
      type="button"
      onClick={() => updateChart(counts)}
      className={`${bar.button} ${bar.outlined}`}
    >
      <span>Update<span className="@max-[620px]:hidden"> chart</span></span>
      <span className="rounded-tag bg-brand-tint px-1.5 text-[11px] font-semibold">
        {pendingChanges}<span className="@max-[820px]:hidden"> change{pendingChanges > 1 ? 's' : ''}</span>
      </span>
    </button>
  );
}
