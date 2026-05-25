import { MACD } from "technicalindicators";
import type {
  Candle,
  IndicatorSeries,
  Signal,
  Strategy,
} from "@/lib/strategies/types";

/**
 * MACD (Moving Average Convergence Divergence) — momentum indikátor.
 *
 * Princip: rozdíl rychlé a pomalé EMA (MACD line) ukazuje sílu trendu.
 * Když MACD line protne signal line (EMA z MACD line) zdola nahoru, momentum
 * se zrychluje směrem nahoru → BUY. Opačně SELL. Histogram (MACD − signal)
 * vizualizuje sílu/slábnutí trendu.
 *
 * Logika obchodů:
 *  - BUY: MACD line protne signal line zdola nahoru (bullish crossover).
 *  - SELL: MACD line protne signal line shora dolů (bearish crossover).
 */

interface MACDValue {
  MACD?: number;
  signal?: number;
  histogram?: number;
}

function alignToCandles<T>(values: T[], candleCount: number): (T | null)[] {
  const offset = Math.max(0, candleCount - values.length);
  const result: (T | null)[] = new Array(candleCount).fill(null);
  for (let i = 0; i < values.length && offset + i < candleCount; i++) {
    result[offset + i] = values[i];
  }
  return result;
}

export const macdStrategy: Strategy = {
  id: "macd",
  name: "MACD Crossover",
  description:
    "Trend-following momentum strategie. Sleduje rozdíl dvou EMA a jejich vyhlazený signál — vstupuje při změně směru momenta.",
  difficulty: "intermediate",
  implemented: true,
  parameters: [
    {
      name: "fastPeriod",
      label: "Rychlá EMA",
      type: "number",
      default: 12,
      min: 2,
      max: 50,
      step: 1,
      description: "Krátkodobá EMA, reaguje rychle na cenu.",
    },
    {
      name: "slowPeriod",
      label: "Pomalá EMA",
      type: "number",
      default: 26,
      min: 5,
      max: 100,
      step: 1,
      description: "Dlouhodobá EMA, vyhlazuje trend. Musí být větší než rychlá.",
    },
    {
      name: "signalPeriod",
      label: "Signal EMA",
      type: "number",
      default: 9,
      min: 2,
      max: 50,
      step: 1,
      description: "EMA aplikovaná na MACD line — slouží jako trigger.",
    },
  ],

  generateSignals(candles: Candle[], params): Signal[] {
    const fastPeriod = Number(params.fastPeriod ?? 12);
    const slowPeriod = Number(params.slowPeriod ?? 26);
    const signalPeriod = Number(params.signalPeriod ?? 9);

    if (fastPeriod >= slowPeriod) return [];
    if (candles.length < slowPeriod + signalPeriod) return [];

    const closes = candles.map((c) => c.close);
    const raw = MACD.calculate({
      values: closes,
      fastPeriod,
      slowPeriod,
      signalPeriod,
      SimpleMAOscillator: false,
      SimpleMASignal: false,
    });
    const aligned = alignToCandles<MACDValue>(raw, candles.length);

    const signals: Signal[] = [];

    for (let i = 1; i < candles.length; i++) {
      const prev = aligned[i - 1];
      const curr = aligned[i];
      if (!prev || !curr) continue;
      if (
        prev.MACD === undefined ||
        prev.signal === undefined ||
        curr.MACD === undefined ||
        curr.signal === undefined
      ) {
        continue;
      }

      // Bullish crossover: MACD protíná signal zdola nahoru → BUY
      if (prev.MACD <= prev.signal && curr.MACD > curr.signal) {
        signals.push({
          time: candles[i].time,
          type: "BUY",
          price: candles[i].close,
          reason: `MACD ${curr.MACD.toFixed(3)} protnul signal ${curr.signal.toFixed(3)} zdola`,
        });
      }
      // Bearish crossover: MACD protíná signal shora dolů → SELL
      else if (prev.MACD >= prev.signal && curr.MACD < curr.signal) {
        signals.push({
          time: candles[i].time,
          type: "SELL",
          price: candles[i].close,
          reason: `MACD ${curr.MACD.toFixed(3)} protnul signal ${curr.signal.toFixed(3)} shora`,
        });
      }
    }

    return signals;
  },

  minCandles(params) {
    const slow = Number(params.slowPeriod ?? 26);
    const signal = Number(params.signalPeriod ?? 9);
    return slow + signal;
  },

  computeIndicators(candles: Candle[], params): IndicatorSeries[] {
    const fastPeriod = Number(params.fastPeriod ?? 12);
    const slowPeriod = Number(params.slowPeriod ?? 26);
    const signalPeriod = Number(params.signalPeriod ?? 9);

    if (fastPeriod >= slowPeriod) return [];
    if (candles.length < slowPeriod + signalPeriod) return [];

    const closes = candles.map((c) => c.close);
    const raw = MACD.calculate({
      values: closes,
      fastPeriod,
      slowPeriod,
      signalPeriod,
      SimpleMAOscillator: false,
      SimpleMASignal: false,
    });
    const aligned = alignToCandles<MACDValue>(raw, candles.length);

    const macdLine = aligned
      .map((v, i) =>
        v === null || v.MACD === undefined
          ? null
          : { time: candles[i].time, value: v.MACD },
      )
      .filter((p): p is { time: number; value: number } => p !== null);

    const signalLine = aligned
      .map((v, i) =>
        v === null || v.signal === undefined
          ? null
          : { time: candles[i].time, value: v.signal },
      )
      .filter((p): p is { time: number; value: number } => p !== null);

    const histogram = aligned
      .map((v, i) =>
        v === null || v.histogram === undefined
          ? null
          : { time: candles[i].time, value: v.histogram },
      )
      .filter((p): p is { time: number; value: number } => p !== null);

    return [
      {
        name: "Histogram",
        color: "#64748b",
        data: histogram,
        pane: "macd",
        seriesType: "histogram",
      },
      {
        name: "MACD",
        color: "#3b82f6",
        data: macdLine,
        pane: "macd",
        refLines: [{ value: 0, color: "rgba(120,120,120,0.5)" }],
      },
      {
        name: "Signal",
        color: "#f59e0b",
        data: signalLine,
        pane: "macd",
      },
    ];
  },
};
