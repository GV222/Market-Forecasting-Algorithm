/**
 * Inteligentní návrh parametrů strategie podle počtu svíček v backtestu.
 *
 * Princip: relativní velikost period vůči datasetu rozhoduje o citlivosti.
 *  - Krátký dataset → krátké periody (citlivější, více signálů, ale šum).
 *  - Dlouhý dataset → delší periody (kvalitnější trendy, méně falešných signálů).
 *
 * Tabulky níže jsou heuristika z domény — nejsou to optimalizované hodnoty.
 */

import { expectedCandleCount, intervalToMs } from "@/lib/dateRange";

/** Návrh parametrů — neexistující strategie vrátí prázdný objekt. */
export function suggestParams(
  strategyId: string,
  candleCount: number,
): Record<string, number | string> {
  switch (strategyId) {
    case "sma-crossover":
      return suggestSma(candleCount);
    case "rsi":
      return suggestRsi(candleCount);
    case "bollinger":
      return suggestBollinger(candleCount);
    case "macd":
      return suggestMacd(candleCount);
    default:
      return {};
  }
}

function suggestSma(n: number): Record<string, number> {
  if (n < 100) return { shortWindow: 5, longWindow: 15 };
  if (n < 300) return { shortWindow: 10, longWindow: 30 };
  if (n < 1000) return { shortWindow: 20, longWindow: 50 };
  return { shortWindow: 50, longWindow: 200 };
}

function suggestRsi(n: number): Record<string, number> {
  if (n < 100) return { period: 7, oversold: 25, overbought: 75 };
  if (n < 500) return { period: 14, oversold: 30, overbought: 70 };
  return { period: 21, oversold: 30, overbought: 70 };
}

function suggestBollinger(n: number): Record<string, number> {
  if (n < 100) return { period: 10, stdDev: 2 };
  if (n < 500) return { period: 20, stdDev: 2 };
  return { period: 20, stdDev: 2.5 };
}

function suggestMacd(n: number): Record<string, number> {
  if (n < 200) return { fastPeriod: 6, slowPeriod: 13, signalPeriod: 4 };
  if (n < 1000) return { fastPeriod: 12, slowPeriod: 26, signalPeriod: 9 };
  return { fastPeriod: 19, slowPeriod: 39, signalPeriod: 9 };
}

/**
 * Spočítá očekávaný počet svíček z časového rozsahu + intervalu.
 * Wrapper nad `expectedCandleCount` — používá se v UI před voláním `suggestParams`.
 */
export function candleCountForRange(
  startTime: number,
  endTime: number,
  interval: string,
): number {
  return expectedCandleCount(startTime, endTime, interval);
}

/**
 * Porovná aktuální parametry s navrženými. Vrací `true` jen pokud
 * VŠECHNY hodnoty z návrhu odpovídají aktuálním (ostatní parametry strategie ignoruje).
 */
export function paramsMatchSuggestion(
  current: Record<string, number | string>,
  suggested: Record<string, number | string>,
): boolean {
  const keys = Object.keys(suggested);
  if (keys.length === 0) return false;
  for (const key of keys) {
    if (Number(current[key]) !== Number(suggested[key])) return false;
  }
  return true;
}

/** Pomocná — odhad počtu svíček z `dateRange`-style timestamps. */
export function countCandles(
  startMs: number,
  endMs: number,
  interval: string,
): number {
  return Math.max(0, Math.ceil((endMs - startMs) / intervalToMs(interval)));
}
