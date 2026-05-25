import { RSI } from "technicalindicators";
import type {
  Candle,
  IndicatorSeries,
  Signal,
  Strategy,
} from "@/lib/strategies/types";

/**
 * RSI (Relative Strength Index) — momentum oscilátor v rozsahu 0–100.
 *
 * Princip: měří rychlost a velikost cenových změn. Hodnota nad 70 znamená
 * překoupený trh (riziko poklesu), pod 30 přeprodaný (potenciál růstu).
 *
 * Logika obchodů:
 *  - BUY: když RSI bylo pod oversold úrovní a nyní ji protíná zdola nahoru
 *    (cena se odráží od přeprodané zóny → potenciál růstu).
 *  - SELL: když RSI bylo nad overbought úrovní a nyní ji protíná shora dolů
 *    (cena se vrací z překoupené zóny → potenciál poklesu).
 */

/** Zarovnání kratšího pole indikátoru na délku candles (přední padding null). */
function alignToCandles<T>(values: T[], candleCount: number): (T | null)[] {
  const offset = Math.max(0, candleCount - values.length);
  const result: (T | null)[] = new Array(candleCount).fill(null);
  for (let i = 0; i < values.length && offset + i < candleCount; i++) {
    result[offset + i] = values[i];
  }
  return result;
}

export const rsiStrategy: Strategy = {
  id: "rsi",
  name: "RSI Oscillator",
  description:
    "Mean-reversion strategie založená na Relative Strength Indexu. Identifikuje překoupené a přeprodané situace a obchoduje proti aktuálnímu pohybu.",
  difficulty: "beginner",
  implemented: true,
  parameters: [
    {
      name: "period",
      label: "RSI perioda",
      type: "number",
      default: 14,
      min: 2,
      max: 50,
      step: 1,
      description: "Počet svíček pro výpočet RSI. Klasická hodnota je 14.",
    },
    {
      name: "oversold",
      label: "Oversold úroveň",
      type: "number",
      default: 30,
      min: 5,
      max: 50,
      step: 1,
      description: "Pod touto hodnotou je trh přeprodaný. Default 30.",
    },
    {
      name: "overbought",
      label: "Overbought úroveň",
      type: "number",
      default: 70,
      min: 50,
      max: 95,
      step: 1,
      description: "Nad touto hodnotou je trh překoupený. Default 70.",
    },
  ],

  generateSignals(candles: Candle[], params): Signal[] {
    const period = Number(params.period ?? 14);
    const oversold = Number(params.oversold ?? 30);
    const overbought = Number(params.overbought ?? 70);

    if (oversold >= overbought) return [];
    if (candles.length < period + 1) return [];

    const closes = candles.map((c) => c.close);
    const rsiValues = RSI.calculate({ values: closes, period });
    const aligned = alignToCandles(rsiValues, candles.length);

    const signals: Signal[] = [];

    for (let i = 1; i < candles.length; i++) {
      const prev = aligned[i - 1];
      const curr = aligned[i];
      if (prev === null || curr === null) continue;

      // RSI prochází zdola přes oversold úroveň → BUY (odraz od přeprodané zóny)
      if (prev < oversold && curr >= oversold) {
        signals.push({
          time: candles[i].time,
          type: "BUY",
          price: candles[i].close,
          reason: `RSI ${curr.toFixed(1)} se vrací z přeprodané zóny (< ${oversold})`,
        });
      }
      // RSI prochází shora přes overbought úroveň → SELL (návrat z překoupené zóny)
      else if (prev > overbought && curr <= overbought) {
        signals.push({
          time: candles[i].time,
          type: "SELL",
          price: candles[i].close,
          reason: `RSI ${curr.toFixed(1)} klesá z překoupené zóny (> ${overbought})`,
        });
      }
    }

    return signals;
  },

  minCandles(params) {
    return Number(params.period ?? 14) + 1;
  },

  computeIndicators(candles: Candle[], params): IndicatorSeries[] {
    const period = Number(params.period ?? 14);
    const oversold = Number(params.oversold ?? 30);
    const overbought = Number(params.overbought ?? 70);

    if (candles.length < period + 1) return [];

    const closes = candles.map((c) => c.close);
    const rsiValues = RSI.calculate({ values: closes, period });
    const aligned = alignToCandles(rsiValues, candles.length);

    const data = aligned
      .map((v, i) =>
        v === null ? null : { time: candles[i].time, value: v },
      )
      .filter((p): p is { time: number; value: number } => p !== null);

    return [
      {
        name: `RSI ${period}`,
        color: "#a855f7",
        data,
        pane: "rsi",
        refLines: [
          { value: overbought, color: "#ef4444", label: `Overbought ${overbought}` },
          { value: oversold, color: "#10b981", label: `Oversold ${oversold}` },
          { value: 50, color: "rgba(120,120,120,0.4)" },
        ],
      },
    ];
  },
};
