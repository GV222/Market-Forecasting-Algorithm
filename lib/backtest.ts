import type { Candle, Signal } from "@/lib/strategies/types";

/**
 * Backtest engine — simuluje long-only obchodování na historických datech.
 *
 * Pravidla:
 *  - Long-only (nakupujeme pouze, když nemáme pozici; prodáváme pouze, když pozici máme).
 *  - Vstup/výstup za close cenu signálové svíčky.
 *  - Z každého obchodu se odečítá poplatek (default 0.1 % na stranu).
 *  - HOLD signály se ignorují (nedělá se nic).
 *
 * Tato zjednodušení jsou pro vzdělávací účely dostatečná. Reálné nasazení
 * by řešilo i slippage, market impact, krátké pozice a velikost pozice.
 */

/** Jeden uzavřený nebo otevřený obchod. */
export interface Trade {
  /** Čas vstupu (sekundy). */
  entryTime: number;
  /** Čas výstupu (sekundy) — `null` pokud pozice ještě běží na konci backtestu. */
  exitTime: number | null;
  entryPrice: number;
  exitPrice: number | null;
  /** Množství aktiva (např. BTC) — kolik jsme za vstupní kapitál koupili po odečtení fee. */
  quantity: number;
  /** Hodnota investovaná na vstupu (v quote měně, např. USDT). */
  entryValue: number;
  /** Hodnota inkasovaná na výstupu po odečtení fee (`null` pokud ještě běží). */
  exitValue: number | null;
  /** Profit/loss v quote měně (`null` pokud běží). */
  pnl: number | null;
  /** P/L v procentech (`null` pokud běží). */
  pnlPercent: number | null;
}

/** Bod equity křivky — hodnota portfolia v čase. */
export interface EquityPoint {
  time: number;
  /** Celková hodnota portfolia (cash + případná otevřená pozice oceněná close cenou). */
  value: number;
}

/** Kompletní výsledek backtestu. */
export interface BacktestResult {
  initialCapital: number;
  finalValue: number;
  feeRate: number;
  trades: Trade[];
  equity: EquityPoint[];
  /** Buy & Hold equity křivka pro srovnání (stejný počáteční kapitál). */
  buyHoldEquity: EquityPoint[];
}

export interface BacktestParams {
  /** Počáteční kapitál v quote měně (default 10 000). */
  initialCapital?: number;
  /** Poplatek na stranu obchodu jako desetinné číslo (0.001 = 0.1 %). */
  fee?: number;
}

/**
 * Spustí backtest — projde svíčky chronologicky, aplikuje signály a sleduje portfolio.
 */
export function runBacktest(
  candles: Candle[],
  signals: Signal[],
  params: BacktestParams = {},
): BacktestResult {
  const initialCapital = params.initialCapital ?? 10_000;
  const fee = params.fee ?? 0.001; // 0.1 %

  if (candles.length === 0) {
    return {
      initialCapital,
      finalValue: initialCapital,
      feeRate: fee,
      trades: [],
      equity: [],
      buyHoldEquity: [],
    };
  }

  // Index signálů podle času pro O(1) lookup
  const signalByTime = new Map<number, Signal>();
  for (const s of signals) {
    if (s.type !== "HOLD") signalByTime.set(s.time, s);
  }

  let cash = initialCapital;
  let positionQty = 0; // množství aktiva drženo
  let openTrade: Trade | null = null;

  const trades: Trade[] = [];
  const equity: EquityPoint[] = [];

  for (const candle of candles) {
    const signal = signalByTime.get(candle.time);

    if (signal) {
      if (signal.type === "BUY" && positionQty === 0 && cash > 0) {
        // Nákup celým cashem (long-only, all-in)
        const investedAfterFee = cash * (1 - fee);
        positionQty = investedAfterFee / signal.price;
        const trade: Trade = {
          entryTime: signal.time,
          exitTime: null,
          entryPrice: signal.price,
          exitPrice: null,
          quantity: positionQty,
          entryValue: cash, // nominální hodnota (před fee) — pro výpočet P/L
          exitValue: null,
          pnl: null,
          pnlPercent: null,
        };
        openTrade = trade;
        trades.push(trade);
        cash = 0;
      } else if (signal.type === "SELL" && positionQty > 0 && openTrade) {
        // Uzavření pozice — odečteme fee z proceeds
        const grossProceeds = positionQty * signal.price;
        const netProceeds = grossProceeds * (1 - fee);

        openTrade.exitTime = signal.time;
        openTrade.exitPrice = signal.price;
        openTrade.exitValue = netProceeds;
        openTrade.pnl = netProceeds - openTrade.entryValue;
        openTrade.pnlPercent = (openTrade.pnl / openTrade.entryValue) * 100;

        cash = netProceeds;
        positionQty = 0;
        openTrade = null;
      }
    }

    // Mark-to-market: hodnota portfolia po této svíčce
    const portfolioValue = cash + positionQty * candle.close;
    equity.push({ time: candle.time, value: portfolioValue });
  }

  // Pokud končíme s otevřenou pozicí, doplníme exit za poslední close
  if (openTrade && positionQty > 0) {
    const last = candles[candles.length - 1];
    openTrade.exitTime = last.time;
    openTrade.exitPrice = last.close;
    const grossProceeds = positionQty * last.close;
    const netProceeds = grossProceeds * (1 - fee);
    openTrade.exitValue = netProceeds;
    openTrade.pnl = netProceeds - openTrade.entryValue;
    openTrade.pnlPercent = (openTrade.pnl / openTrade.entryValue) * 100;
  }

  // Buy & Hold srovnání — koupíme za první close, držíme do konce
  const firstClose = candles[0].close;
  const lastClose = candles[candles.length - 1].close;
  const bhQty = (initialCapital * (1 - fee)) / firstClose;
  const buyHoldEquity = candles.map((c) => ({
    time: c.time,
    value: bhQty * c.close,
  }));

  void lastClose; // explicitně použito pro mark-to-market v poslední iteraci výše

  const finalValue = equity[equity.length - 1]?.value ?? initialCapital;

  return {
    initialCapital,
    finalValue,
    feeRate: fee,
    trades,
    equity,
    buyHoldEquity,
  };
}
