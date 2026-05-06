import type { Strategy } from "@/lib/strategies/types";
import { smaCrossoverStrategy } from "./smaCrossover";
import { rsiStrategy } from "./rsi";
import { bollingerStrategy } from "./bollinger";
import { macdStrategy } from "./macd";
import { meanReversionStrategy } from "./meanReversion";
import { mlPredictorStrategy } from "./mlPredictor";

/**
 * Registr všech dostupných strategií.
 *
 * Pořadí v poli určuje pořadí v UI dropdownu — jdeme od nejjednodušší
 * po nejsložitější, aby měl uživatel přehled o křivce učení.
 */
export const strategies: Strategy[] = [
  smaCrossoverStrategy,
  rsiStrategy,
  bollingerStrategy,
  macdStrategy,
  meanReversionStrategy,
  mlPredictorStrategy,
];

/** Najde strategii podle ID; vrací undefined pokud neexistuje. */
export function getStrategyById(id: string): Strategy | undefined {
  return strategies.find((s) => s.id === id);
}

/** Default strategie při startu aplikace. */
export const DEFAULT_STRATEGY_ID = "sma-crossover";

export type { Strategy } from "@/lib/strategies/types";
