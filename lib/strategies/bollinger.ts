import { BollingerBands } from "technicalindicators";
import type {
  Candle,
  IndicatorSeries,
  Signal,
  Strategy,
} from "@/lib/strategies/types";

/**
 * Bollinger Bands — pásma kolem klouzavého průměru o N standardních odchylek.
 *
 * Princip mean reversion: pokud cena protne dolní pásmo, je „statisticky"
 * příliš nízko a obvykle se vrací k průměru — proto BUY. Symetricky pro SELL
 * při protnutí horního pásma. Šíře pásem reflektuje aktuální volatilitu.
 *
 * Logika obchodů:
 *  - BUY: cena protne dolní pásmo zdola nahoru (vrací se z extrému).
 *  - SELL: cena protne horní pásmo shora dolů.
 */

interface BBValue {
  upper: number;
  middle: number;
  lower: number;
}

function alignToCandles<T>(values: T[], candleCount: number): (T | null)[] {
  const offset = Math.max(0, candleCount - values.length);
  const result: (T | null)[] = new Array(candleCount).fill(null);
  for (let i = 0; i < values.length && offset + i < candleCount; i++) {
    result[offset + i] = values[i];
  }
  return result;
}

export const bollingerStrategy: Strategy = {
  id: "bollinger",
  name: "Bollinger Bands",
  description:
    "Volatility-based mean-reversion strategie. Předpokládá, že cena se po extrémních pohybech vrací k průměru — obchoduje na odrazech od pásem.",
  difficulty: "intermediate",
  implemented: true,
  parameters: [
    {
      name: "period",
      label: "Perioda SMA",
      type: "number",
      default: 20,
      min: 5,
      max: 100,
      step: 1,
      description: "Počet svíček pro výpočet středního pásma. Klasika je 20.",
    },
    {
      name: "stdDev",
      label: "Násobič směrodatné odchylky",
      type: "number",
      default: 2,
      min: 1,
      max: 4,
      step: 0.1,
      description: "Šíře pásem v jednotkách std. dev. Vyšší = méně signálů.",
    },
  ],

  generateSignals(candles: Candle[], params): Signal[] {
    const period = Number(params.period ?? 20);
    const stdDev = Number(params.stdDev ?? 2);

    if (candles.length < period + 1) return [];

    const closes = candles.map((c) => c.close);
    const raw = BollingerBands.calculate({ period, stdDev, values: closes });
    const aligned = alignToCandles<BBValue>(raw, candles.length);

    const signals: Signal[] = [];

    for (let i = 1; i < candles.length; i++) {
      const prev = aligned[i - 1];
      const curr = aligned[i];
      if (!prev || !curr) continue;

      const prevClose = candles[i - 1].close;
      const currClose = candles[i].close;

      // Cena protíná dolní pásmo zdola nahoru → BUY
      if (prevClose <= prev.lower && currClose > curr.lower) {
        signals.push({
          time: candles[i].time,
          type: "BUY",
          price: currClose,
          reason: `Cena se odrazila od dolního pásma (${curr.lower.toFixed(2)})`,
        });
      }
      // Cena protíná horní pásmo shora dolů → SELL
      else if (prevClose >= prev.upper && currClose < curr.upper) {
        signals.push({
          time: candles[i].time,
          type: "SELL",
          price: currClose,
          reason: `Cena spadla pod horní pásmo (${curr.upper.toFixed(2)})`,
        });
      }
    }

    return signals;
  },

  minCandles(params) {
    return Number(params.period ?? 20) + 1;
  },

  computeIndicators(candles: Candle[], params): IndicatorSeries[] {
    const period = Number(params.period ?? 20);
    const stdDev = Number(params.stdDev ?? 2);

    if (candles.length < period) return [];

    const closes = candles.map((c) => c.close);
    const raw = BollingerBands.calculate({ period, stdDev, values: closes });
    const aligned = alignToCandles<BBValue>(raw, candles.length);

    const extract = (key: keyof BBValue) =>
      aligned
        .map((v, i) =>
          v === null ? null : { time: candles[i].time, value: v[key] },
        )
        .filter((p): p is { time: number; value: number } => p !== null);

    return [
      { name: "BB Upper", color: "#ef4444", data: extract("upper"), pane: "main" },
      { name: "BB Middle", color: "#f59e0b", data: extract("middle"), pane: "main" },
      { name: "BB Lower", color: "#10b981", data: extract("lower"), pane: "main" },
    ];
  },
};
