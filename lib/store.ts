import { create } from "zustand";
import { fetchCandles } from "@/lib/binanceApi";
import { runBacktest, type BacktestResult } from "@/lib/backtest";
import { computeMetrics, periodsPerYearForInterval, type Metrics } from "@/lib/metrics";
import { DEFAULT_STRATEGY_ID, getStrategyById } from "@/lib/strategies";
import { getDefaultParams, type Candle, type Signal } from "@/lib/strategies/types";
import { rangeToTimestamps, validateCustomRange, type DateRange } from "@/lib/dateRange";

/** Stav paginace — kolikátá dávka se právě stahuje. */
export interface BacktestProgress {
  current: number;
  total: number;
}

/** Centrální stav aplikace — backtest dashboard. */
interface BacktestState {
  // === Konfigurace ===
  symbol: string;
  interval: string;
  candleLimit: number;
  strategyId: string;
  parameters: Record<string, number | string>;
  /** Časový rozsah backtestu — preset nebo vlastní [od, do]. */
  dateRange: DateRange;

  // === Data a výsledky ===
  candles: Candle[];
  signals: Signal[];
  result: BacktestResult | null;
  metrics: Metrics | null;

  // === UI stav ===
  loading: boolean;
  error: string | null;
  /** Nekritické varování (např. částečně stažená data) — backtest běží dál. */
  warning: string | null;
  /** Průběh paginace — null mimo aktivní stahování. */
  progress: BacktestProgress | null;
  /** Příznak, že už proběhl alespoň jeden backtest — UI pak skryje placeholder. */
  hasRun: boolean;

  // === Actions ===
  setSymbol: (symbol: string) => void;
  setInterval: (interval: string) => void;
  setCandleLimit: (limit: number) => void;
  setStrategyId: (id: string) => void;
  setParameter: (name: string, value: number | string) => void;
  setParameters: (next: Record<string, number | string>) => void;
  setDateRange: (partial: Partial<DateRange>) => void;
  resetParameters: () => void;
  runBacktestAction: () => Promise<void>;
  clearResult: () => void;
}

/** Výchozí strategie a její parametry. */
function initialParameters(): Record<string, number | string> {
  const strat = getStrategyById(DEFAULT_STRATEGY_ID);
  return strat ? getDefaultParams(strat) : {};
}

/** Výchozí časový rozsah — posledních 90 dní. */
const DEFAULT_DATE_RANGE: DateRange = {
  mode: "preset",
  preset: "90d",
};

export const useBacktestStore = create<BacktestState>((set, get) => ({
  // Defaults
  symbol: "BTCUSDT",
  interval: "1d",
  candleLimit: 500,
  strategyId: DEFAULT_STRATEGY_ID,
  parameters: initialParameters(),
  dateRange: DEFAULT_DATE_RANGE,

  candles: [],
  signals: [],
  result: null,
  metrics: null,

  loading: false,
  error: null,
  warning: null,
  progress: null,
  hasRun: false,

  setSymbol: (symbol) => set({ symbol }),
  setInterval: (interval) => set({ interval }),
  setCandleLimit: (candleLimit) => set({ candleLimit }),

  setStrategyId: (id) => {
    const strat = getStrategyById(id);
    set({
      strategyId: id,
      parameters: strat ? getDefaultParams(strat) : {},
    });
  },

  setParameter: (name, value) =>
    set((state) => ({
      parameters: { ...state.parameters, [name]: value },
    })),

  setParameters: (next) =>
    set((state) => ({
      parameters: { ...state.parameters, ...next },
    })),

  setDateRange: (partial) =>
    set((state) => ({
      dateRange: { ...state.dateRange, ...partial },
    })),

  resetParameters: () => {
    const strat = getStrategyById(get().strategyId);
    set({ parameters: strat ? getDefaultParams(strat) : {} });
  },

  clearResult: () =>
    set({
      candles: [],
      signals: [],
      result: null,
      metrics: null,
      error: null,
      warning: null,
      progress: null,
      hasRun: false,
    }),

  runBacktestAction: async () => {
    const { symbol, interval, strategyId, parameters, dateRange } = get();
    const strategy = getStrategyById(strategyId);

    if (!strategy) {
      set({ error: "Strategie nebyla nalezena.", loading: false });
      return;
    }

    if (!strategy.implemented) {
      set({
        error: `Strategie "${strategy.name}" zatím není implementovaná. Bude k dispozici v dalších týdnech.`,
        loading: false,
      });
      return;
    }

    // Validace vlastního rozsahu — než vůbec sáhneme na API.
    if (dateRange.mode === "custom") {
      const validationError = validateCustomRange(dateRange.customFrom, dateRange.customTo);
      if (validationError) {
        set({ error: validationError, loading: false });
        return;
      }
    }

    set({
      loading: true,
      error: null,
      warning: null,
      progress: null,
    });

    try {
      // 1) Převod rozsahu na unix timestamps (ms).
      const { startTime, endTime } = rangeToTimestamps(dateRange);

      // 2) Stáhneme svíčky — paginovaně, s průběžným hlášením progressu.
      const { candles, partialError } = await fetchCandles({
        symbol,
        interval,
        startTime,
        endTime,
        onProgress: (current, total) => {
          set({ progress: { current, total } });
        },
      });

      // 3) Kontrola minimálního počtu svíček pro vybranou strategii.
      const required = strategy.minCandles?.(parameters) ?? 0;
      if (candles.length < required) {
        set({
          loading: false,
          progress: null,
          error: `Nedostatek dat pro vybranou strategii. Potřebujete alespoň ${required} svíček, k dispozici je ${candles.length}. Zkuste delší časový rozsah nebo kratší interval.`,
          candles,
          signals: [],
          result: null,
          metrics: null,
        });
        return;
      }

      // 4) Vygenerujeme signály.
      const signals = strategy.generateSignals(candles, parameters);

      // 5) Simulujeme obchody.
      const result = runBacktest(candles, signals);

      // 6) Spočítáme metriky.
      const metrics = computeMetrics(result, periodsPerYearForInterval(interval));

      set({
        candles,
        signals,
        result,
        metrics,
        loading: false,
        progress: null,
        hasRun: true,
        error: null,
        // Pokud paginace selhala uprostřed, zobrazíme jen varování.
        warning: partialError ?? null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      set({
        loading: false,
        progress: null,
        error: message,
        candles: [],
        signals: [],
        result: null,
        metrics: null,
      });
    }
  },
}));
