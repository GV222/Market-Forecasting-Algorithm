import type { Strategy } from "@/lib/strategies/types";

/**
 * Mean Reversion — pokročilá strategie pro Týden 3.
 *
 * Plánovaná logika:
 *  - Vypočítat z-score (vzdálenost od klouzavého průměru v jednotkách směrodatných odchylek).
 *  - BUY když z-score < -threshold (cena je výrazně pod průměrem).
 *  - SELL když z-score > +threshold nebo cena návrátí k průměru.
 *  - Volitelně kombinovat s objemovou validací.
 */
export const meanReversionStrategy: Strategy = {
  id: "mean-reversion",
  name: "Mean Reversion (Z-Score)",
  description:
    "Statistický přístup — předpokládá, že extrémní odchylky od průměru se vrací. Nakupuje výrazně podhodnocené situace.",
  difficulty: "advanced",
  implemented: false,
  parameters: [
    { name: "lookback", label: "Lookback perioda", type: "number", default: 50, min: 10, max: 200, step: 1 },
    {
      name: "entryZScore",
      label: "Entry Z-Score",
      type: "number",
      default: 2,
      min: 1,
      max: 4,
      step: 0.1,
    },
    {
      name: "exitZScore",
      label: "Exit Z-Score",
      type: "number",
      default: 0,
      min: -1,
      max: 2,
      step: 0.1,
    },
  ],
  generateSignals() {
    // TODO (Týden 3): Vlastní implementace z-score statistiky
    return [];
  },
};
