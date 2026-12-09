import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { Trade } from '@/lib/signals';
import type { Candle } from '@/types/market';
import { signalMarks, type SignalMark } from './signalMarks';

/*
  TradingView Lightweight Charts wrapped as a React component.
  The library draws on its own <canvas>, so we read our token values
  from CSS and pass them in. Change a token → the chart follows.
  Entries = green arrow + "Entry" chip under the candle, exits = red arrow + "Exit" chip above it (signalMarks.ts).
*/

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function PriceChart({ candles, trades }: { candles: Candle[]; trades?: Trade[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const buy = token('--color-buy');
    const sell = token('--color-sell');

    const chart = createChart(ref.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: token('--color-surface') },
        textColor: token('--color-text-tertiary'),
        fontFamily: token('--font-sans'),
        fontSize: 11,
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: token('--color-chart-grid') } },
      rightPriceScale: { borderColor: token('--color-border-subtle'), scaleMargins: { top: 0.05, bottom: 0.05 } },
      timeScale: { borderColor: token('--color-border-subtle'), timeVisible: true, barSpacing: 10 },
      crosshair: { mode: 0 },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: buy,
      downColor: sell,
      wickUpColor: buy,
      wickDownColor: sell,
      borderVisible: false,
    });
    series.setData(candles.map((c) => ({ ...c, time: c.time as UTCTimestamp })));

    if (trades?.length) {
      const indexAt = new Map(candles.map((c, i) => [c.time, i]));
      const marks: SignalMark[] = [];
      const add = (time: number, kind: SignalMark['kind']) => {
        const index = indexAt.get(time);
        if (index !== undefined) marks.push({ time: time as UTCTimestamp, index, kind, price: candles[index][kind === 'entry' ? 'low' : 'high'] });
      };
      for (const t of trades) {
        add(t.entryTime, 'entry');
        if (t.exitTime !== null) add(t.exitTime, 'exit');
      }
      marks.sort((a, b) => (a.time as number) - (b.time as number));
      series.attachPrimitive(
        signalMarks(chart, series, candles, marks, {
          entry: { arrow: buy, bg: token('--color-chip-buy-bg'), text: token('--color-chip-buy-text') },
          exit: { arrow: sell, bg: token('--color-chip-sell-bg'), text: token('--color-chip-sell-text') },
          font: `500 10.5px ${token('--font-sans')}`,
          radius: parseFloat(token('--radius-tag')),
        }),
      );
    }

    chart.timeScale().scrollToRealTime();
    return () => chart.remove();
  }, [candles, trades]);

  return <div ref={ref} className="h-full w-full" />;
}
