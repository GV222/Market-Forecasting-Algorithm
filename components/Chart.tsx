"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
  type LogicalRange,
  type MouseEventParams,
  ColorType,
  LineStyle,
  CrosshairMode,
} from "lightweight-charts";

import type { Candle, IndicatorSeries, Signal } from "@/lib/strategies/types";

interface ChartProps {
  candles: Candle[];
  signals: Signal[];
  indicators?: IndicatorSeries[];
  /** Výška hlavního pane v px. */
  height?: number;
}

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  time: number | null;
  candle?: Candle;
  values: { name: string; value: number; color: string }[];
}

/**
 * Svíčkový graf s podporou separátních panes pro RSI/MACD a custom tooltipem.
 * Hlavní pane vykresluje svíčky + 'main' indikátory (SMA, Bollinger). RSI/MACD
 * dostávají vlastní stacknutý chart se synchronizovanou časovou osou.
 */
export function Chart({ candles, signals, indicators = [], height = 480 }: ChartProps) {
  const mainRef = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null);
  const macdRef = useRef<HTMLDivElement>(null);

  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    time: null,
    values: [],
  });

  const mainIndicators = indicators.filter((i) => (i.pane ?? "main") === "main");
  const rsiIndicators = indicators.filter((i) => i.pane === "rsi");
  const macdIndicators = indicators.filter((i) => i.pane === "macd");

  const hasRsi = rsiIndicators.length > 0;
  const hasMacd = macdIndicators.length > 0;

  useEffect(() => {
    if (!mainRef.current) return;

    const baseLayout = {
      background: { type: ColorType.Solid, color: "transparent" },
      textColor: "rgb(180, 195, 215)",
      fontFamily: "var(--font-sans), system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      fontSize: 11,
    };
    const baseGrid = {
      vertLines: { color: "rgba(80, 95, 115, 0.15)", style: LineStyle.Dotted },
      horzLines: { color: "rgba(80, 95, 115, 0.15)", style: LineStyle.Dotted },
    };

    // ============ HLAVNÍ PANE (svíčky + main overlay indikátory) ============
    const mainChart = createChart(mainRef.current, {
      width: mainRef.current.clientWidth,
      height,
      layout: baseLayout,
      grid: baseGrid,
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "rgba(80, 95, 115, 0.3)" },
      timeScale: {
        borderColor: "rgba(80, 95, 115, 0.3)",
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const candleSeries: ISeriesApi<"Candlestick"> = mainChart.addCandlestickSeries({
      upColor: "#10b981",
      downColor: "#ef4444",
      borderUpColor: "#10b981",
      borderDownColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    );

    // Overlay indikátory v hlavním pane (SMA, Bollinger)
    const mainSeriesRefs: { name: string; color: string; series: ISeriesApi<"Line"> }[] = [];
    for (const ind of mainIndicators) {
      const line = mainChart.addLineSeries({
        color: ind.color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        title: ind.name,
      });
      line.setData(ind.data.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
      mainSeriesRefs.push({ name: ind.name, color: ind.color, series: line });
    }

    // BUY/SELL značky
    if (signals.length > 0) {
      const markers = signals
        .filter((s) => s.type !== "HOLD")
        .map((s) => ({
          time: s.time as Time,
          position: s.type === "BUY" ? ("belowBar" as const) : ("aboveBar" as const),
          color: s.type === "BUY" ? "#10b981" : "#ef4444",
          shape: s.type === "BUY" ? ("arrowUp" as const) : ("arrowDown" as const),
          text: s.type,
        }));
      candleSeries.setMarkers(markers);
    }

    // ============ RSI PANE ============
    let rsiChart: IChartApi | null = null;
    const rsiSeriesRefs: { name: string; color: string; series: ISeriesApi<"Line"> }[] = [];
    if (hasRsi && rsiRef.current) {
      rsiChart = createChart(rsiRef.current, {
        width: rsiRef.current.clientWidth,
        height: 140,
        layout: baseLayout,
        grid: baseGrid,
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: "rgba(80, 95, 115, 0.3)" },
        timeScale: { visible: false },
        handleScale: false,
        handleScroll: false,
      });
      for (const ind of rsiIndicators) {
        const line = rsiChart.addLineSeries({
          color: ind.color,
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: true,
          title: ind.name,
        });
        line.setData(ind.data.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
        rsiSeriesRefs.push({ name: ind.name, color: ind.color, series: line });

        // Referenční linky (oversold / overbought)
        for (const ref of ind.refLines ?? []) {
          line.createPriceLine({
            price: ref.value,
            color: ref.color ?? "rgba(120,120,120,0.5)",
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: ref.label ?? "",
          });
        }
      }
    }

    // ============ MACD PANE ============
    let macdChart: IChartApi | null = null;
    const macdSeriesRefs: {
      name: string;
      color: string;
      series: ISeriesApi<"Line"> | ISeriesApi<"Histogram">;
    }[] = [];
    if (hasMacd && macdRef.current) {
      macdChart = createChart(macdRef.current, {
        width: macdRef.current.clientWidth,
        height: 140,
        layout: baseLayout,
        grid: baseGrid,
        crosshair: { mode: CrosshairMode.Normal },
        rightPriceScale: { borderColor: "rgba(80, 95, 115, 0.3)" },
        timeScale: { visible: false },
        handleScale: false,
        handleScroll: false,
      });
      for (const ind of macdIndicators) {
        if (ind.seriesType === "histogram") {
          const hist = macdChart.addHistogramSeries({
            color: ind.color,
            priceLineVisible: false,
            lastValueVisible: false,
            title: ind.name,
          });
          hist.setData(
            ind.data.map((p) => ({
              time: p.time as UTCTimestamp,
              value: p.value,
              color: p.value >= 0 ? "#10b98180" : "#ef444480",
            })),
          );
          macdSeriesRefs.push({ name: ind.name, color: ind.color, series: hist });
        } else {
          const line = macdChart.addLineSeries({
            color: ind.color,
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: true,
            title: ind.name,
          });
          line.setData(ind.data.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
          macdSeriesRefs.push({ name: ind.name, color: ind.color, series: line });

          for (const ref of ind.refLines ?? []) {
            line.createPriceLine({
              price: ref.value,
              color: ref.color ?? "rgba(120,120,120,0.5)",
              lineWidth: 1,
              lineStyle: LineStyle.Dashed,
              axisLabelVisible: false,
              title: ref.label ?? "",
            });
          }
        }
      }
    }

    // ============ SYNC ČASOVÉ OSY ============
    const syncTo = (target: IChartApi | null, range: LogicalRange | null) => {
      if (!target || !range) return;
      target.timeScale().setVisibleLogicalRange(range);
    };
    const onRangeChange = (r: LogicalRange | null) => {
      syncTo(rsiChart, r);
      syncTo(macdChart, r);
    };
    mainChart.timeScale().subscribeVisibleLogicalRangeChange(onRangeChange);

    mainChart.timeScale().fitContent();

    // ============ CUSTOM TOOLTIP ============
    const candleByTime = new Map<number, Candle>();
    for (const c of candles) candleByTime.set(c.time, c);

    const onCrosshair = (param: MouseEventParams) => {
      if (!param.time || !param.point || param.point.x < 0 || param.point.y < 0) {
        setTooltip((t) => ({ ...t, visible: false }));
        return;
      }
      const t = Number(param.time);
      const candle = candleByTime.get(t);

      const values: { name: string; value: number; color: string }[] = [];
      for (const ref of mainSeriesRefs) {
        const v = param.seriesData.get(ref.series);
        if (v && "value" in v && typeof v.value === "number") {
          values.push({ name: ref.name, value: v.value, color: ref.color });
        }
      }
      // Hodnoty z RSI/MACD pane — najdeme přes ref.data podle času (param.seriesData
      // tam nedosáhne, protože jsou to jiné chart instances).
      for (const ind of [...rsiIndicators, ...macdIndicators]) {
        const point = ind.data.find((p) => p.time === t);
        if (point) values.push({ name: ind.name, value: point.value, color: ind.color });
      }

      setTooltip({
        visible: true,
        x: param.point.x,
        y: param.point.y,
        time: t,
        candle,
        values,
      });
    };
    mainChart.subscribeCrosshairMove(onCrosshair);

    // ============ RESIZE ============
    const ro = new ResizeObserver(() => {
      if (mainRef.current) {
        mainChart.applyOptions({ width: mainRef.current.clientWidth });
      }
      if (rsiChart && rsiRef.current) {
        rsiChart.applyOptions({ width: rsiRef.current.clientWidth });
      }
      if (macdChart && macdRef.current) {
        macdChart.applyOptions({ width: macdRef.current.clientWidth });
      }
    });
    if (mainRef.current) ro.observe(mainRef.current);

    return () => {
      ro.disconnect();
      mainChart.timeScale().unsubscribeVisibleLogicalRangeChange(onRangeChange);
      mainChart.unsubscribeCrosshairMove(onCrosshair);
      mainChart.remove();
      rsiChart?.remove();
      macdChart?.remove();
    };
  }, [candles, signals, indicators, height, hasRsi, hasMacd]);

  return (
    <div className="relative w-full space-y-1">
      <div ref={mainRef} className="w-full" style={{ height }} />
      {hasRsi && (
        <div className="border-t border-border/50 pt-1">
          <div className="px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            RSI
          </div>
          <div ref={rsiRef} className="w-full" style={{ height: 140 }} />
        </div>
      )}
      {hasMacd && (
        <div className="border-t border-border/50 pt-1">
          <div className="px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            MACD
          </div>
          <div ref={macdRef} className="w-full" style={{ height: 140 }} />
        </div>
      )}

      {tooltip.visible && tooltip.time !== null && (
        <ChartTooltip tooltip={tooltip} containerHeight={height} />
      )}
    </div>
  );
}

function ChartTooltip({
  tooltip,
  containerHeight,
}: {
  tooltip: TooltipState;
  containerHeight: number;
}) {
  if (tooltip.time === null) return null;

  // Posun do druhého kvadrantu, ať netiká kurzor.
  const xOffset = tooltip.x > 200 ? -180 : 12;
  const yOffset = tooltip.y > containerHeight - 120 ? -120 : 12;

  const date = new Date(tooltip.time * 1000).toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[180px] rounded-md border border-border bg-card/95 p-2.5 text-xs shadow-lg backdrop-blur-sm"
      style={{ left: tooltip.x + xOffset, top: tooltip.y + yOffset }}
    >
      <div className="mb-1.5 font-mono text-[11px] font-medium text-muted-foreground">{date}</div>
      {tooltip.candle && (
        <div className="mb-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[11px]">
          <span className="text-muted-foreground">O</span>
          <span>{tooltip.candle.open.toFixed(2)}</span>
          <span className="text-muted-foreground">H</span>
          <span className="text-emerald-500">{tooltip.candle.high.toFixed(2)}</span>
          <span className="text-muted-foreground">L</span>
          <span className="text-rose-500">{tooltip.candle.low.toFixed(2)}</span>
          <span className="text-muted-foreground">C</span>
          <span>{tooltip.candle.close.toFixed(2)}</span>
        </div>
      )}
      {tooltip.values.length > 0 && (
        <div className="space-y-0.5 border-t border-border/50 pt-1.5 font-mono text-[11px]">
          {tooltip.values.map((v) => (
            <div key={v.name} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: v.color }}
                />
                <span className="text-muted-foreground">{v.name}</span>
              </span>
              <span>{v.value.toFixed(3)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
