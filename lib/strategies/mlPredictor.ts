import type { Strategy } from "@/lib/strategies/types";

/**
 * ML Predictor — kostra pro Týden 3.
 *
 * Plánovaná logika:
 *  - Trénink jednoduchého neuronu (TensorFlow.js) přímo v prohlížeči.
 *  - Vstupní features: posledních N close cen, volumes, RSI, atd.
 *  - Output: pravděpodobnost růstu v příští svíčce.
 *  - BUY když pravděpodobnost > buyThreshold.
 *  - SELL když pravděpodobnost < sellThreshold.
 *
 * POZN: TensorFlow.js NENÍ v package.json — přidá se v Týdnu 3.
 *       Důvod: je to těžká dependency (~150 MB), nechceme ji zatím tahat zbytečně.
 */
export const mlPredictorStrategy: Strategy = {
  id: "ml-predictor",
  name: "ML Predictor (TensorFlow.js)",
  description:
    "Experimentální strategie využívající jednoduchý neuronový síťový model trénovaný v prohlížeči.",
  difficulty: "advanced",
  implemented: false,
  parameters: [
    { name: "lookback", label: "Lookback (features)", type: "number", default: 20, min: 5, max: 60, step: 1 },
    { name: "epochs", label: "Trénovací epochy", type: "number", default: 50, min: 10, max: 500, step: 10 },
    {
      name: "buyThreshold",
      label: "Práh pro BUY (0-1)",
      type: "number",
      default: 0.6,
      min: 0.5,
      max: 0.95,
      step: 0.01,
    },
    {
      name: "sellThreshold",
      label: "Práh pro SELL (0-1)",
      type: "number",
      default: 0.4,
      min: 0.05,
      max: 0.5,
      step: 0.01,
    },
  ],
  generateSignals() {
    // TODO (Týden 3): Implementace pomocí @tensorflow/tfjs
    //   1. Připravit features: rolling windows close diffs, RSI, volume z-score
    //   2. Train/test split (např. 70/30)
    //   3. tf.sequential s 1-2 dense vrstvami
    //   4. fit() na train set, predikce na test set
    //   5. Generování signálů z předpovědí
    return [];
  },
};
