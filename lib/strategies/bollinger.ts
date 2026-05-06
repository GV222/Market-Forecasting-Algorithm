import type { Strategy } from "@/lib/strategies/types";

/**
 * Bollinger Bands — kostra strategie pro Týden 2.
 *
 * Plánovaná logika:
 *  - Vypočítat střední pásmo (SMA) + horní/dolní pásmo (± N standardních odchylek).
 *  - BUY když cena protne dolní pásmo zdola nahoru.
 *  - SELL když cena protne horní pásmo shora dolů.
 */
export const bollingerStrategy: Strategy = {
  id: "bollinger",
  name: "Bollinger Bands",
  description:
    "Volatility-based strategie — obchoduje na odrazech od horního a dolního pásma kolem klouzavého průměru.",
  difficulty: "intermediate",
  implemented: false,
  parameters: [
    { name: "period", label: "Perioda SMA", type: "number", default: 20, min: 5, max: 100, step: 1 },
    {
      name: "stdDev",
      label: "Násobič směrodatné odchylky",
      type: "number",
      default: 2,
      min: 1,
      max: 4,
      step: 0.1,
    },
  ],
  generateSignals() {
    // TODO (Týden 2): Implementace pomocí `technicalindicators`:
    //   import { BollingerBands } from "technicalindicators";
    //   const bb = BollingerBands.calculate({ period, stdDev, values: closes });
    return [];
  },
};
