/**
 * Sdílené typy pro obchodní strategie a backtestování.
 *
 * Každá strategie implementuje rozhraní `Strategy` a vrací sérii signálů
 * (BUY / SELL / HOLD), které backtest engine konvertuje na simulované obchody.
 */

/** Obtížnost strategie — určuje barvu badge v UI. */
export type Difficulty = "beginner" | "intermediate" | "advanced";

/** Mapování obtížnosti na emoji pro vizuální značení. */
export const DIFFICULTY_EMOJI: Record<Difficulty, string> = {
  beginner: "🟢",
  intermediate: "🟡",
  advanced: "🔴",
};

/** Lidsky čitelný popisek obtížnosti (česky). */
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: "Začátečník",
  intermediate: "Pokročilý",
  advanced: "Expert",
};

/**
 * Konfigurace jednoho parametru strategie — UI z toho dynamicky vygeneruje input.
 *
 * - `type: "number"` → numerický input (s volitelnými min/max)
 * - `type: "select"` → dropdown s `options`
 */
export interface ParamConfig {
  name: string;
  label: string;
  type: "number" | "select";
  default: number | string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  description?: string;
}

/** Jedna OHLCV svíčka. Čas je vždy v sekundách (Lightweight Charts konvence). */
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Obchodní signál vygenerovaný strategií pro konkrétní svíčku. */
export interface Signal {
  time: number;
  type: "BUY" | "SELL" | "HOLD";
  price: number;
  /** Volitelný text vysvětlující, proč signál vznikl (pro tooltipy). */
  reason?: string;
}

/** Referenční vodorovná linka v separátním pane (např. RSI 30 / 70). */
export interface ReferenceLine {
  value: number;
  color?: string;
  label?: string;
}

/**
 * Volitelný indikátorový overlay, který chce strategie vykreslit do grafu.
 * `pane` určuje, kam se má série vykreslit:
 *   - 'main'  → překryv nad svíčkami (default — SMA, Bollinger Bands)
 *   - 'rsi'   → samostatný pane pod hlavním grafem se škálou 0–100
 *   - 'macd'  → samostatný pane pro MACD (line + signal + histogram)
 */
export interface IndicatorSeries {
  name: string;
  color: string;
  data: { time: number; value: number }[];
  /** Default 'main'. */
  pane?: "main" | "rsi" | "macd";
  /** Default 'line'. Použít 'histogram' pro MACD histogram. */
  seriesType?: "line" | "histogram";
  /** Horizontální referenční linky v pane (jen pro RSI/MACD pane). */
  refLines?: ReferenceLine[];
}

/**
 * Hlavní rozhraní strategie. `generateSignals` je pure funkce —
 * dostane svíčky + parametry a vrátí sérii signálů.
 */
export interface Strategy {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  parameters: ParamConfig[];
  /** Pokud je `false`, UI zobrazí "Coming soon" a tlačítko Run se zablokuje. */
  implemented?: boolean;
  /** Vygeneruje obchodní signály pro dané svíčky a parametry. */
  generateSignals(candles: Candle[], params: Record<string, number | string>): Signal[];
  /** Volitelně vrátí indikátorové overlaye pro vykreslení do grafu (např. SMA linie). */
  computeIndicators?(candles: Candle[], params: Record<string, number | string>): IndicatorSeries[];
  /**
   * Volitelně sdělí, kolik svíček strategie minimálně potřebuje, aby vůbec
   * mohla generovat smysluplné signály (např. dlouhá perioda SMA + 1).
   * UI tuto hodnotu použije pro varování při nedostatku dat.
   */
  minCandles?(params: Record<string, number | string>): number;
}

/** Pomocná funkce — vytáhne výchozí hodnoty parametrů ze schématu. */
export function getDefaultParams(strategy: Strategy): Record<string, number | string> {
  const result: Record<string, number | string> = {};
  for (const p of strategy.parameters) {
    result[p.name] = p.default;
  }
  return result;
}
