import type { Strategy } from "@/lib/strategies/types";

/**
 * RSI (Relative Strength Index) — kostra strategie pro Týden 2.
 *
 * Plánovaná logika:
 *  - Spočítat RSI z period close cen (default 14 svíček).
 *  - BUY když RSI < oversold threshold (default 30) a vrací se nahoru.
 *  - SELL když RSI > overbought threshold (default 70) a vrací se dolů.
 */
export const rsiStrategy: Strategy = {
  id: "rsi",
  name: "RSI Oscillator",
  description:
    "Mean-reversion strategie založená na Relative Strength Indexu. Nakupuje při překoupenosti, prodává při přeprodanosti.",
  difficulty: "beginner",
  implemented: false,
  parameters: [
    { name: "period", label: "RSI perioda", type: "number", default: 14, min: 2, max: 50, step: 1 },
    {
      name: "oversold",
      label: "Oversold úroveň",
      type: "number",
      default: 30,
      min: 5,
      max: 50,
      step: 1,
    },
    {
      name: "overbought",
      label: "Overbought úroveň",
      type: "number",
      default: 70,
      min: 50,
      max: 95,
      step: 1,
    },
  ],
  generateSignals() {
    // TODO (Týden 2): Implementovat pomocí balíčku `technicalindicators`:
    //   import { RSI } from "technicalindicators";
    //   const values = RSI.calculate({ values: closes, period });
    //   ...detekovat přechod přes oversold/overbought hranice
    return [];
  },
};
