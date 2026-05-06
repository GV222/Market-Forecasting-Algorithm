import type { Strategy } from "@/lib/strategies/types";

/**
 * MACD (Moving Average Convergence Divergence) — kostra strategie pro Týden 2.
 *
 * Plánovaná logika:
 *  - Vypočítat MACD linii (EMA12 - EMA26) a signal linii (EMA9 z MACD).
 *  - BUY když MACD protne signal linii zdola nahoru.
 *  - SELL při protnutí shora dolů.
 */
export const macdStrategy: Strategy = {
  id: "macd",
  name: "MACD Crossover",
  description:
    "Trend-following strategie využívající rozdíl dvou exponenciálních klouzavých průměrů a jejich signal linii.",
  difficulty: "intermediate",
  implemented: false,
  parameters: [
    { name: "fastPeriod", label: "Rychlá EMA", type: "number", default: 12, min: 2, max: 50, step: 1 },
    { name: "slowPeriod", label: "Pomalá EMA", type: "number", default: 26, min: 5, max: 100, step: 1 },
    {
      name: "signalPeriod",
      label: "Signal EMA",
      type: "number",
      default: 9,
      min: 2,
      max: 50,
      step: 1,
    },
  ],
  generateSignals() {
    // TODO (Týden 2): import { MACD } from "technicalindicators";
    return [];
  },
};
