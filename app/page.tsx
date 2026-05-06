"use client";

import { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, Loader2, Menu, Play, X } from "lucide-react";

import { Header } from "@/components/Header";
import { SymbolPicker } from "@/components/SymbolPicker";
import { IntervalPicker } from "@/components/IntervalPicker";
import { DateRangePicker } from "@/components/DateRangePicker";
import { StrategyPicker } from "@/components/StrategyPicker";
import { ParameterEditor } from "@/components/ParameterEditor";
import { ChartLoader } from "@/components/ChartLoader";
import { EquityCurve } from "@/components/EquityCurve";
import { StatsPanel } from "@/components/StatsPanel";
import { TradesTable } from "@/components/TradesTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBacktestStore } from "@/lib/store";
import { getStrategyById } from "@/lib/strategies";
import { formatRangeLabel, rangeToTimestamps } from "@/lib/dateRange";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const {
    candles,
    signals,
    result,
    metrics,
    loading,
    error,
    warning,
    progress,
    hasRun,
    strategyId,
    parameters,
    dateRange,
    runBacktestAction,
  } = useBacktestStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const strategy = getStrategyById(strategyId);
  const indicators = useMemo(() => {
    if (!strategy?.computeIndicators || candles.length === 0) return [];
    return strategy.computeIndicators(candles, parameters);
  }, [strategy, candles, parameters]);

  const isImplemented = strategy?.implemented ?? false;

  // Popisek rozsahu nad cenovým grafem — preferujeme vybraný rozsah z pickeru,
  // takže uživatel vidí, co se chystá backtestovat i před prvním spuštěním.
  const rangeLabel = useMemo(() => {
    const { startTime, endTime } = rangeToTimestamps(dateRange);
    return formatRangeLabel(
      startTime,
      endTime,
      candles.length > 0 ? candles.length : undefined,
    );
  }, [dateRange, candles.length]);

  // Text tlačítka — během paginace ukazujeme „Stahuji X/Y dávky…", jinak standardní stavy.
  const buttonContent = (() => {
    if (!loading) {
      return (
        <>
          <Play className="h-4 w-4" />
          Spustit backtest
        </>
      );
    }
    if (progress && progress.total > 1) {
      return (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Stahuji {progress.current}/{progress.total} dávky…
        </>
      );
    }
    return (
      <>
        <Loader2 className="h-4 w-4 animate-spin" />
        Backtestuji…
      </>
    );
  })();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      {/* Mobile sidebar toggle */}
      <div className="container flex items-center justify-between border-b border-border py-2 lg:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSidebarOpen((v) => !v)}
          className="gap-2"
        >
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          {sidebarOpen ? "Skrýt nastavení" : "Nastavení"}
        </Button>
      </div>

      <div className="container flex-1 py-6">
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* ============ SIDEBAR ============ */}
          <aside
            className={cn(
              "lg:sticky lg:top-[72px] lg:self-start",
              sidebarOpen ? "block" : "hidden lg:block",
            )}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">
                  Konfigurace
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <SymbolPicker />
                <IntervalPicker />
                <DateRangePicker />
                <StrategyPicker />

                <div className="border-t border-border pt-4">
                  <div className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Parametry
                  </div>
                  <ParameterEditor />
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={runBacktestAction}
                  disabled={loading || !isImplemented}
                >
                  {buttonContent}
                </Button>

                {!isImplemented && (
                  <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                    Tato strategie zatím není implementovaná. Bude k dispozici v
                    dalších týdnech.
                  </p>
                )}
              </CardContent>
            </Card>
          </aside>

          {/* ============ MAIN AREA ============ */}
          <main className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive-foreground">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <div>
                  <div className="font-medium text-destructive">Chyba při backtestu</div>
                  <div className="mt-0.5 text-muted-foreground">{error}</div>
                </div>
              </div>
            )}

            {warning && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <div className="font-medium text-amber-500">Částečná data</div>
                  <div className="mt-0.5 text-muted-foreground">{warning}</div>
                </div>
              </div>
            )}

            {/* Cenový graf */}
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                <div className="space-y-1">
                  <CardTitle>Cenový graf</CardTitle>
                  <div className="font-mono text-xs text-muted-foreground">
                    Backtest: {rangeLabel}
                  </div>
                </div>
                {result && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {candles.length} svíček ·{" "}
                    {signals.filter((s) => s.type !== "HOLD").length} signálů
                  </span>
                )}
              </CardHeader>
              <CardContent>
                {loading && !hasRun ? (
                  <Skeleton className="h-[480px] w-full" />
                ) : candles.length > 0 ? (
                  <ChartLoader candles={candles} signals={signals} indicators={indicators} />
                ) : (
                  <EmptyState
                    title="Spusť svůj první backtest"
                    body="Vyber pár, interval, časový rozsah a strategii v levém panelu, pak klikni na „Spustit backtest“. Graf zobrazí historické svíčky a vstupní/výstupní signály strategie."
                  />
                )}
              </CardContent>
            </Card>

            {/* Statistiky */}
            {metrics && (
              <section className="animate-fade-in">
                <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
                  Výsledky
                </h2>
                <StatsPanel metrics={metrics} />
              </section>
            )}

            {/* Equity křivka */}
            {result && result.equity.length > 0 && (
              <Card className="animate-fade-in">
                <CardHeader className="pb-3">
                  <CardTitle>Vývoj portfolia vs Buy & Hold</CardTitle>
                </CardHeader>
                <CardContent>
                  <EquityCurve result={result} />
                </CardContent>
              </Card>
            )}

            {/* Tabulka obchodů */}
            {result && (
              <Card className="animate-fade-in">
                <CardHeader className="pb-3">
                  <CardTitle>Obchody</CardTitle>
                </CardHeader>
                <CardContent>
                  <TradesTable trades={result.trades} />
                </CardContent>
              </Card>
            )}

            <footer className="pt-2 text-center text-xs text-muted-foreground">
              ⚠️ Vzdělávací projekt · Toto není investiční rada · Past performance neguarantuje
              budoucí výnosy
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-[440px] flex-col items-center justify-center rounded-md border border-dashed border-border text-center">
      <div className="text-base font-medium">{title}</div>
      <p className="mt-2 max-w-sm px-6 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
