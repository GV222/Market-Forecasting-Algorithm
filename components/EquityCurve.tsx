"use client";

import { useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { BacktestResult } from "@/lib/backtest";
import { formatNumber } from "@/lib/utils";

interface EquityCurveProps {
  result: BacktestResult;
  height?: number;
}

/**
 * Equity křivka — vývoj hodnoty portfolia v čase, srovnání se strategií Buy & Hold.
 * Recharts (vs Lightweight Charts) — pro hladké linie a area fill je vhodnější.
 */
export function EquityCurve({ result, height = 280 }: EquityCurveProps) {
  // Spojíme strategii a B&H do jednoho datasetu pro Recharts
  const data = useMemo(() => {
    const bhMap = new Map(result.buyHoldEquity.map((p) => [p.time, p.value]));
    return result.equity.map((p) => ({
      time: p.time,
      strategy: p.value,
      buyHold: bhMap.get(p.time) ?? null,
      label: new Date(p.time * 1000).toLocaleDateString("cs-CZ", {
        day: "numeric",
        month: "short",
      }),
    }));
  }, [result]);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(158 64% 52%)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="hsl(158 64% 52%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(80, 95, 115, 0.2)" />
        <XAxis
          dataKey="label"
          stroke="rgb(140, 155, 175)"
          fontSize={11}
          tick={{ fill: "rgb(140, 155, 175)" }}
          minTickGap={40}
        />
        <YAxis
          stroke="rgb(140, 155, 175)"
          fontSize={11}
          tick={{ fill: "rgb(140, 155, 175)" }}
          tickFormatter={(v: number) => formatNumber(v, 0)}
          width={70}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(222 18% 8%)",
            border: "1px solid hsl(217 19% 18%)",
            borderRadius: 6,
            fontSize: 12,
          }}
          labelStyle={{ color: "rgb(180, 195, 215)" }}
          formatter={(value: number, name: string) => [
            `${formatNumber(value, 2)} USDT`,
            name === "strategy" ? "Strategie" : "Buy & Hold",
          ]}
        />
        <Legend
          wrapperStyle={{ fontSize: 12 }}
          formatter={(value) => (value === "strategy" ? "Strategie" : "Buy & Hold")}
        />
        <Area
          type="monotone"
          dataKey="strategy"
          stroke="hsl(158 64% 52%)"
          strokeWidth={2}
          fill="url(#equityGradient)"
        />
        <Line
          type="monotone"
          dataKey="buyHold"
          stroke="hsl(217 91% 60%)"
          strokeWidth={1.5}
          dot={false}
          strokeDasharray="4 4"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
