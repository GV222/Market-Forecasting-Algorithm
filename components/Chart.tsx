"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
  ColorType,
  LineStyle,
  CrosshairMode,
} from "lightweight-charts";

import type { Candle, IndicatorSeries, Signal } from "@/lib/strategies/types";

interface ChartProps {
  candles: Candle[];
  signals: Signal[];
  indicators?: IndicatorSeries[];
  /** Výška grafu v pixelech. */
  height?: number;
}

/**
 * Svíčkový graf (Lightweight Charts) s overlay indikátory a BUY/SELL značkami.
 *
 * Komponenta je čistě klientská — knihovna `lightweight-charts` přistupuje
 * k DOM/window a v SSR by spadla. V `app/page.tsx` ji proto nahráváme přes
 * `next/dynamic` s `ssr: false`.
 */
export function Chart({ candles, signals, indicators = [], height = 480 }: ChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "rgb(180, 195, 215)",
        fontFamily:
          "var(--font-sans), system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "rgba(80, 95, 115, 0.15)", style: LineStyle.Dotted },
        horzLines: { color: "rgba(80, 95, 115, 0.15)", style: LineStyle.Dotted },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: "rgba(80, 95, 115, 0.3)" },
      timeScale: {
        borderColor: "rgba(80, 95, 115, 0.3)",
        timeVisible: true,
        secondsVisible: false,
      },
    });
    chartRef.current = chart;

    const candleSeries: ISeriesApi<"Candlestick"> = chart.addCandlestickSeries({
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

    // Indikátorové linie (např. SMA krátká + dlouhá)
    for (const ind of indicators) {
      const line = chart.addLineSeries({
        color: ind.color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        title: ind.name,
      });
      line.setData(
        ind.data.map((p) => ({
          time: p.time as UTCTimestamp,
          value: p.value,
        })),
      );
    }

    // BUY/SELL značky na svíčkách
    if (signals.length > 0) {
      const markers = signals
        .filter((s) => s.type !== "HOLD")
        .map((s) => ({
          time: s.time as Time,
          position: s.type === "BUY" ? ("belowBar" as const) : ("aboveBar" as const),
          color: s.type === "BUY" ? "#10b981" : "#ef4444",
          shape:
            s.type === "BUY" ? ("arrowUp" as const) : ("arrowDown" as const),
          text: s.type,
        }));
      candleSeries.setMarkers(markers);
    }

    chart.timeScale().fitContent();

    // Resize observer — graf se přizpůsobí šířce kontejneru
    const ro = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, signals, indicators, height]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
