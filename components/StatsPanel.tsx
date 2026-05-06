"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Activity,
  TrendingDown,
  Trophy,
  ListChecks,
  Scale,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Metrics } from "@/lib/metrics";
import { Card } from "@/components/ui/card";
import { cn, formatNumber, formatPercent } from "@/lib/utils";

interface StatsPanelProps {
  metrics: Metrics;
}

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "positive" | "negative" | "neutral";
  hint?: string;
}

function StatCard({ label, value, icon: Icon, tone = "neutral", hint }: StatCardProps) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-400"
      : tone === "negative"
        ? "text-rose-400"
        : "text-foreground";
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <Icon className={cn("h-3.5 w-3.5", toneClass)} aria-hidden />
      </div>
      <div className={cn("mt-2 font-mono text-xl font-semibold tabular-nums", toneClass)}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-muted-foreground">{hint}</div>}
    </Card>
  );
}

export function StatsPanel({ metrics }: StatsPanelProps) {
  const totalTone = metrics.totalReturnPct >= 0 ? "positive" : "negative";
  const buyHoldTone = metrics.buyHoldReturnPct >= 0 ? "positive" : "negative";
  const vsBuyHold = metrics.totalReturnPct - metrics.buyHoldReturnPct;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      <StatCard
        label="Celkový výnos"
        value={formatPercent(metrics.totalReturnPct)}
        icon={metrics.totalReturnPct >= 0 ? ArrowUpRight : ArrowDownRight}
        tone={totalTone}
        hint={`vs B&H ${formatPercent(vsBuyHold)}`}
      />
      <StatCard
        label="Buy & Hold"
        value={formatPercent(metrics.buyHoldReturnPct)}
        icon={metrics.buyHoldReturnPct >= 0 ? ArrowUpRight : ArrowDownRight}
        tone={buyHoldTone}
        hint="Pasivní strategie"
      />
      <StatCard
        label="Sharpe ratio"
        value={formatNumber(metrics.sharpeRatio, 2)}
        icon={Scale}
        tone={metrics.sharpeRatio >= 1 ? "positive" : metrics.sharpeRatio < 0 ? "negative" : "neutral"}
        hint="Annualizovaný"
      />
      <StatCard
        label="Max drawdown"
        value={formatPercent(metrics.maxDrawdownPct)}
        icon={TrendingDown}
        tone="negative"
      />
      <StatCard
        label="Win rate"
        value={`${metrics.winRatePct.toFixed(1).replace(".", ",")} %`}
        icon={Trophy}
        tone={metrics.winRatePct >= 50 ? "positive" : "negative"}
        hint={`${metrics.winningTrades} ze ${metrics.totalTrades}`}
      />
      <StatCard
        label="Počet obchodů"
        value={String(metrics.totalTrades)}
        icon={ListChecks}
        tone="neutral"
      />
      <StatCard
        label="Průměrný obchod"
        value={formatPercent(metrics.avgTradePct)}
        icon={Activity}
        tone={metrics.avgTradePct >= 0 ? "positive" : "negative"}
      />
      <StatCard
        label="Ztrátové obchody"
        value={String(metrics.losingTrades)}
        icon={ArrowDownRight}
        tone="negative"
      />
    </div>
  );
}
