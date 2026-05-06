import type { BacktestResult, EquityPoint, Trade } from "@/lib/backtest";

/** Souhrnné metriky backtestu — slouží pro StatsPanel. */
export interface Metrics {
  /** Celkový výnos strategie v procentech. */
  totalReturnPct: number;
  /** Celkový výnos Buy & Hold v procentech (srovnání). */
  buyHoldReturnPct: number;
  /** Annualizovaný Sharpe ratio (předpokládáme 0 % risk-free rate). */
  sharpeRatio: number;
  /** Maximální drawdown v procentech (záporné nebo 0). */
  maxDrawdownPct: number;
  /** Procento ziskových obchodů (jen uzavřené). */
  winRatePct: number;
  /** Počet uzavřených obchodů. */
  totalTrades: number;
  /** Počet uzavřených ziskových obchodů. */
  winningTrades: number;
  /** Počet uzavřených ztrátových obchodů. */
  losingTrades: number;
  /** Průměrný P/L na obchod (v procentech). */
  avgTradePct: number;
}

/**
 * Spočte všechny metriky z výsledku backtestu.
 *
 * @param periodsPerYear Počet period za rok pro annualizaci Sharpe.
 *                       Pro denní svíčky 365, pro 4h ~2190, pro 1h ~8760.
 *                       Default 365 (denní).
 */
export function computeMetrics(result: BacktestResult, periodsPerYear: number = 365): Metrics {
  const { initialCapital, finalValue, equity, buyHoldEquity, trades } = result;

  const totalReturnPct = ((finalValue - initialCapital) / initialCapital) * 100;

  const buyHoldFinal = buyHoldEquity[buyHoldEquity.length - 1]?.value ?? initialCapital;
  const buyHoldReturnPct = ((buyHoldFinal - initialCapital) / initialCapital) * 100;

  const sharpeRatio = computeSharpe(equity, periodsPerYear);
  const maxDrawdownPct = computeMaxDrawdown(equity);

  const closedTrades = trades.filter((t): t is Trade & { pnl: number } => t.pnl !== null);
  const winningTrades = closedTrades.filter((t) => t.pnl > 0).length;
  const losingTrades = closedTrades.filter((t) => t.pnl <= 0).length;
  const winRatePct = closedTrades.length > 0 ? (winningTrades / closedTrades.length) * 100 : 0;

  const avgTradePct =
    closedTrades.length > 0
      ? closedTrades.reduce((sum, t) => sum + (t.pnlPercent ?? 0), 0) / closedTrades.length
      : 0;

  return {
    totalReturnPct,
    buyHoldReturnPct,
    sharpeRatio,
    maxDrawdownPct,
    winRatePct,
    totalTrades: closedTrades.length,
    winningTrades,
    losingTrades,
    avgTradePct,
  };
}

/**
 * Sharpe ratio = mean(returns) / std(returns) * sqrt(periodsPerYear).
 * Risk-free rate se zanedbává (= 0).
 */
function computeSharpe(equity: EquityPoint[], periodsPerYear: number): number {
  if (equity.length < 2) return 0;

  const returns: number[] = [];
  for (let i = 1; i < equity.length; i++) {
    const prev = equity[i - 1].value;
    const curr = equity[i].value;
    if (prev > 0) returns.push((curr - prev) / prev);
  }

  if (returns.length === 0) return 0;

  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
  const std = Math.sqrt(variance);

  if (std === 0) return 0;

  return (mean / std) * Math.sqrt(periodsPerYear);
}

/**
 * Maximum drawdown — největší procentuální propad od historického vrcholu.
 * Vrací zápornou hodnotu (např. -23.5 znamená propad 23.5 %).
 */
function computeMaxDrawdown(equity: EquityPoint[]): number {
  if (equity.length === 0) return 0;

  let peak = equity[0].value;
  let maxDD = 0;

  for (const point of equity) {
    if (point.value > peak) peak = point.value;
    const dd = peak > 0 ? (point.value - peak) / peak : 0;
    if (dd < maxDD) maxDD = dd;
  }

  return maxDD * 100;
}

/**
 * Pomocná funkce — odhadne počet period za rok podle intervalu svíček.
 * Pro správnou annualizaci Sharpe ratio.
 */
export function periodsPerYearForInterval(interval: string): number {
  const map: Record<string, number> = {
    "1m": 525_600,
    "5m": 105_120,
    "15m": 35_040,
    "30m": 17_520,
    "1h": 8_760,
    "2h": 4_380,
    "4h": 2_190,
    "6h": 1_460,
    "12h": 730,
    "1d": 365,
    "3d": 122,
    "1w": 52,
    "1M": 12,
  };
  return map[interval] ?? 365;
}
