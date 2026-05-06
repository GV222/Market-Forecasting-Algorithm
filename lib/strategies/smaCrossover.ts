import type { Candle, IndicatorSeries, Signal, Strategy } from "@/lib/strategies/types";

/**
 * SMA Crossover — klasická začátečnická strategie.
 *
 * Logika:
 *  - Vypočítáme dvě jednoduché klouzavé průměry (krátká a dlouhá perioda).
 *  - BUY signál vznikne, když krátká SMA protne dlouhou ZDOLA NAHORU (golden cross).
 *  - SELL signál, když protne SHORA DOLŮ (death cross).
 *  - Mimo crossover bod nevracíme žádný signál (žádný HOLD spam).
 */

/** Spočítá SMA pro každý index — vrací `null` pro indexy, kde ještě není dost dat. */
function sma(values: number[], window: number): (number | null)[] {
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (window <= 0 || values.length < window) return result;

  let sum = 0;
  for (let i = 0; i < window; i++) sum += values[i];
  result[window - 1] = sum / window;

  for (let i = window; i < values.length; i++) {
    sum += values[i] - values[i - window];
    result[i] = sum / window;
  }
  return result;
}

export const smaCrossoverStrategy: Strategy = {
  id: "sma-crossover",
  name: "SMA Crossover",
  description:
    "Nákup, když krátká klouzavá průměrná protne dlouhou zdola nahoru (golden cross), prodej při protnutí shora dolů (death cross).",
  difficulty: "beginner",
  implemented: true,
  parameters: [
    {
      name: "shortWindow",
      label: "Krátká SMA (perioda)",
      type: "number",
      default: 20,
      min: 2,
      max: 200,
      step: 1,
      description: "Počet svíček pro krátký klouzavý průměr.",
    },
    {
      name: "longWindow",
      label: "Dlouhá SMA (perioda)",
      type: "number",
      default: 50,
      min: 5,
      max: 500,
      step: 1,
      description: "Počet svíček pro dlouhý klouzavý průměr. Musí být větší než krátká.",
    },
  ],

  generateSignals(candles: Candle[], params): Signal[] {
    const shortWindow = Number(params.shortWindow ?? 20);
    const longWindow = Number(params.longWindow ?? 50);

    if (shortWindow >= longWindow) {
      // Neplatná konfigurace — vrátíme prázdné signály, UI by mělo varovat.
      return [];
    }

    const closes = candles.map((c) => c.close);
    const shortSma = sma(closes, shortWindow);
    const longSma = sma(closes, longWindow);

    const signals: Signal[] = [];

    // Začínáme od indexu, kde je dlouhá SMA definovaná
    for (let i = longWindow; i < candles.length; i++) {
      const prevShort = shortSma[i - 1];
      const prevLong = longSma[i - 1];
      const currShort = shortSma[i];
      const currLong = longSma[i];

      if (prevShort === null || prevLong === null || currShort === null || currLong === null) {
        continue;
      }

      // Golden cross — krátká protíná dlouhou zdola nahoru → BUY
      if (prevShort <= prevLong && currShort > currLong) {
        signals.push({
          time: candles[i].time,
          type: "BUY",
          price: candles[i].close,
          reason: `SMA${shortWindow} protla SMA${longWindow} zdola nahoru`,
        });
      }
      // Death cross — krátká protíná dlouhou shora dolů → SELL
      else if (prevShort >= prevLong && currShort < currLong) {
        signals.push({
          time: candles[i].time,
          type: "SELL",
          price: candles[i].close,
          reason: `SMA${shortWindow} protla SMA${longWindow} shora dolů`,
        });
      }
    }

    return signals;
  },

  minCandles(params) {
    // Pro detekci crossoveru potřebujeme alespoň `longWindow + 1` svíček.
    return Number(params.longWindow ?? 50) + 1;
  },

  computeIndicators(candles: Candle[], params): IndicatorSeries[] {
    const shortWindow = Number(params.shortWindow ?? 20);
    const longWindow = Number(params.longWindow ?? 50);

    const closes = candles.map((c) => c.close);
    const shortSma = sma(closes, shortWindow);
    const longSma = sma(closes, longWindow);

    const toSeries = (values: (number | null)[]) =>
      values
        .map((v, i) => (v === null ? null : { time: candles[i].time, value: v }))
        .filter((p): p is { time: number; value: number } => p !== null);

    return [
      { name: `SMA ${shortWindow}`, color: "#10b981", data: toSeries(shortSma) },
      { name: `SMA ${longWindow}`, color: "#3b82f6", data: toSeries(longSma) },
    ];
  },
};
