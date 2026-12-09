import type { IChartApi, IPrimitivePaneRenderer, ISeriesApi, ISeriesPrimitive, Time } from 'lightweight-charts';
import type { Candle } from '@/types/market';

/*
  Entry and exit marks on the price chart: an arrow plus a small "Entry" / "Exit" chip.
  Entry sits under its candle, Exit above it. When signals are too close together for
  every chip to be readable, the arrows all stay and the chips that would overlap are left out.
*/

export interface SignalMark { time: Time; /** candle number */ index: number; price: number; kind: 'entry' | 'exit' }
interface ChipLook { arrow: string; bg: string; text: string }
export interface MarkLook { entry: ChipLook; exit: ChipLook; font: string; radius: number }

type DrawTarget = Parameters<IPrimitivePaneRenderer['draw']>[0];

const OFFSET = 5; // candle to arrow
const ARROW = 10;
const CHIP_GAP = 2; // arrow to chip
const CHIP_H = 16;
const CHIP_PAD = 5;
const BETWEEN = 4; // least space between two chips
/** Space an arrow and its chip need beyond the candle. */
const ROOM = OFFSET + ARROW + CHIP_GAP + CHIP_H + 4;

const LABEL = { entry: 'Entry', exit: 'Exit' };

export function signalMarks(chart: IChartApi, series: ISeriesApi<'Candlestick'>, candles: Candle[], marks: SignalMark[], look: MarkLook): ISeriesPrimitive<Time> {
  const draw = (target: DrawTarget) =>
    target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
      ctx.font = look.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lastChip = { entry: -Infinity, exit: -Infinity };
      const chips: (() => void)[] = [];

      for (const m of marks) {
        const x = chart.timeScale().timeToCoordinate(m.time);
        const y = series.priceToCoordinate(m.price);
        if (x === null || y === null) continue;
        const { arrow, bg, text } = look[m.kind];
        const away = m.kind === 'entry' ? 1 : -1; // down for entry, up for exit
        const w = ctx.measureText(LABEL[m.kind]).width + CHIP_PAD * 2;

        // decided for every signal, also those off screen, so chips don't flicker while you scroll
        const fits = x - w / 2 >= lastChip[m.kind] + BETWEEN;
        if (fits) lastChip[m.kind] = x + w / 2;
        if (x < 0 || x > mediaSize.width) continue;

        const tip = y + away * OFFSET;
        ctx.fillStyle = arrow;
        ctx.beginPath();
        ctx.moveTo(x, tip);
        ctx.lineTo(x + 5, tip + away * 5);
        ctx.lineTo(x + 1, tip + away * 5);
        ctx.lineTo(x + 1, tip + away * ARROW);
        ctx.lineTo(x - 1, tip + away * ARROW);
        ctx.lineTo(x - 1, tip + away * 5);
        ctx.lineTo(x - 5, tip + away * 5);
        ctx.fill();
        if (!fits) continue;

        const cx = Math.min(Math.max(x, w / 2 + 2), mediaSize.width - w / 2 - 2);
        const cy = tip + away * (ARROW + CHIP_GAP + CHIP_H / 2);
        chips.push(() => {
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.roundRect(cx - w / 2, cy - CHIP_H / 2, w, CHIP_H, look.radius);
          ctx.fill();
          ctx.fillStyle = text;
          ctx.fillText(LABEL[m.kind], cx, cy + 0.5);
        });
      }
      chips.forEach((chip) => chip()); // on top of every arrow
    });

  // Only as much space above and below as the visible chips need, so the candles stay as tall as possible
  const margins = (from: number, to: number) => {
    const room = { above: 0, below: 0 };
    const visible = candles.slice(Math.max(0, Math.floor(from)), Math.ceil(to) + 1);
    if (!visible.length) return room;
    const high = Math.max(...visible.map((c) => c.high));
    const low = Math.min(...visible.map((c) => c.low));
    const perPoint = Math.max(0, chart.panes()[0].getHeight() * 0.9 - ROOM * 2) / (high - low || 1);
    for (const m of marks) {
      if (m.index < from || m.index > to) continue;
      if (m.kind === 'exit') room.above = Math.max(room.above, ROOM - (high - m.price) * perPoint);
      else room.below = Math.max(room.below, ROOM - (m.price - low) * perPoint);
    }
    return room;
  };

  const views = [{ zOrder: () => 'top' as const, renderer: () => ({ draw }) }];
  return {
    paneViews: () => views,
    autoscaleInfo: (from, to) => ({ priceRange: null, margins: margins(from, to) }),
  };
}
