# 📈 Crypto Trading Bot — Backtester

> **Vzdělávací projekt** — školní práce v Next.js 15 + TypeScript.
> Aplikace stahuje historická krypto data z Binance API, aplikuje obchodní
> strategie a simuluje, jak by si vedly v minulosti.

![Screenshot placeholder](./public/screenshot.png)

---

## ✨ Features (Týden 1)

- ⚡ **Next.js 15 + App Router + React 19** (TypeScript, ESLint, Prettier)
- 🎨 **Dark fintech UI** — Tailwind CSS + shadcn/ui, Inter + JetBrains Mono
- 📊 **Lightweight Charts** (TradingView) pro svíčkový graf s BUY/SELL značkami
- 📈 **Recharts** pro equity křivku a srovnání s Buy & Hold
- 🧠 **Modulární strategie** — definované přes společné rozhraní `Strategy`
- 🔌 **API proxy** — `app/api/candles/route.ts` skrývá Binance volání před prohlížečem
- 📦 **Zustand** pro správu stavu
- 📐 **Backtest engine** (long-only, 0.1 % fee, mark-to-market) + sada metrik

---

## 🧪 Strategie

| #   | Strategie                | Obtížnost       | Stav            |
| --- | ------------------------ | --------------- | --------------- |
| 1   | SMA Crossover            | 🟢 Začátečník    | ✅ Hotovo (T1)  |
| 2   | RSI Oscillator           | 🟢 Začátečník    | ⏳ Coming (T2)  |
| 3   | Bollinger Bands          | 🟡 Pokročilý     | ⏳ Coming (T2)  |
| 4   | MACD Crossover           | 🟡 Pokročilý     | ⏳ Coming (T2)  |
| 5   | Mean Reversion (Z-Score) | 🔴 Expert        | ⏳ Coming (T3)  |
| 6   | ML Predictor (TF.js)     | 🔴 Expert        | ⏳ Coming (T3)  |

---

## 🗓 Plán na 4 týdny

- [x] **Týden 1 — Foundations**
  - Setup projektu, dark fintech UI, Binance proxy, datový pipeline
  - SMA Crossover plně funkční, kostry pro 5 dalších strategií
  - Backtest engine + metriky (Sharpe, drawdown, win rate, B&H)
- [ ] **Týden 2 — Indikátorové strategie**
  - Implementace RSI, Bollinger Bands a MACD
  - Vylepšení backtestu (slippage, position sizing)
  - Walk-forward optimalizace parametrů
- [ ] **Týden 3 — Pokročilé strategie & ML**
  - Mean Reversion (Z-Score)
  - ML Predictor v TensorFlow.js (jednoduchá NN)
  - Paper trading se simulovaným účtem
- [ ] **Týden 4 — Sentiment & polish**
  - Krypto novinky (`/api/news` proxy) + integrace do strategií
  - Export výsledků (CSV/PDF)
  - Deploy na Vercel + finální polish

---

## 🚀 Instalace a spuštění

Vyžaduje **Node.js 18.18+** (doporučeno 20+).

```bash
# 1. Instalace závislostí
npm install

# 2. Vývojový server (http://localhost:3000)
npm run dev

# 3. Produkční build
npm run build
npm run start
```

> **Poznámka k React 19:** Pokud `npm install` skončí kvůli peer-dep konfliktu,
> spusť `npm install --legacy-peer-deps`. Volitelně jde místo toho použít `pnpm`.

### Dostupné skripty

| Příkaz           | Popis                              |
| ---------------- | ---------------------------------- |
| `npm run dev`    | Spustí Next.js dev server          |
| `npm run build`  | Produkční build                    |
| `npm run start`  | Spustí produkční build             |
| `npm run lint`   | ESLint check                       |
| `npm run format` | Naformátuje kód přes Prettier      |

---

## 🧱 Architektura

```
trading-bot/
├── app/
│   ├── api/candles/route.ts   # Proxy k Binance API
│   ├── layout.tsx             # Root layout (fonty, dark mode)
│   ├── page.tsx               # Hlavní dashboard
│   └── globals.css            # Tailwind + shadcn proměnné
├── components/
│   ├── ui/                    # shadcn primitiva (Button, Card, Select, …)
│   ├── Header.tsx
│   ├── SymbolPicker.tsx
│   ├── IntervalPicker.tsx
│   ├── StrategyPicker.tsx
│   ├── ParameterEditor.tsx
│   ├── Chart.tsx              # Lightweight Charts (svíčky + signály)
│   ├── ChartLoader.tsx        # Dynamic import wrapper (no SSR)
│   ├── EquityCurve.tsx        # Recharts (portfolio vs B&H)
│   ├── StatsPanel.tsx
│   └── TradesTable.tsx
├── lib/
│   ├── binanceApi.ts          # fetchCandles() s retry
│   ├── backtest.ts            # Engine (long-only)
│   ├── metrics.ts             # Sharpe, drawdown, win rate, …
│   ├── store.ts               # Zustand
│   ├── utils.ts               # cn(), formátování
│   └── strategies/
│       ├── types.ts           # Strategy, Signal, Candle, Difficulty
│       ├── smaCrossover.ts    # ✅ Implementováno
│       ├── rsi.ts             # Kostra
│       ├── bollinger.ts       # Kostra
│       ├── macd.ts            # Kostra
│       ├── meanReversion.ts   # Kostra
│       ├── mlPredictor.ts     # Kostra
│       └── index.ts
└── public/
```

### Datový tok backtestu

```
[ Sidebar ] → setSymbol/setInterval/setStrategy/setParameter (Zustand)
       │
       ▼
[ runBacktestAction ]
   1. fetchCandles(symbol, interval) → /api/candles → Binance
   2. strategy.generateSignals(candles, params)
   3. runBacktest(candles, signals)  → equity, trades
   4. computeMetrics(result)         → Sharpe, drawdown, …
       │
       ▼
[ Chart, EquityCurve, StatsPanel, TradesTable ]
```

---

## ☁️ Deploy na Vercel

```bash
# 1. Push do GitHubu
git init
git add .
git commit -m "feat: initial scaffold (week 1)"
git branch -M main
git remote add origin https://github.com/<user>/trading-bot.git
git push -u origin main

# 2. V Vercel dashboardu klikni "Add New Project" → Import GitHub repo
# 3. Build settings nech default (Next.js auto-detekce)
# 4. Žádné env proměnné v Týdnu 1 nejsou potřeba
```

Aplikace běží jako standardní Next.js — API route `/api/candles` se nasadí
jako Vercel Function automaticky.

---

## ⚠️ Disclaimer

Tento projekt slouží **pouze pro vzdělávací účely**.

- Backtest na historických datech **NEGARANTUJE budoucí výnosy**.
- Skutečné obchodování přináší rizika (slippage, fees, market impact, regulace).
- **Toto NENÍ investiční rada.** Před jakýmkoliv obchodováním si nastuduj
  rizika a poraď se s licencovaným poradcem.
- Autor neručí za žádné finanční ztráty způsobené použitím nebo nepoužitím
  tohoto kódu.

---

## 📜 Licence

MIT — viz `LICENSE` (přidá se v Týdnu 4).
