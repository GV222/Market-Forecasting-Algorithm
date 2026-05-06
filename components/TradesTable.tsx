"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Trade } from "@/lib/backtest";
import { cn, formatNumber, formatPercent, formatTime } from "@/lib/utils";

interface TradesTableProps {
  trades: Trade[];
}

export function TradesTable({ trades }: TradesTableProps) {
  if (trades.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        Strategie negenerovala žádné obchody pro vybrané období a parametry.
      </div>
    );
  }

  return (
    <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
      <Table>
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            <TableHead>#</TableHead>
            <TableHead>Vstup</TableHead>
            <TableHead>Výstup</TableHead>
            <TableHead className="text-right">Vstup. cena</TableHead>
            <TableHead className="text-right">Výst. cena</TableHead>
            <TableHead className="text-right">Množství</TableHead>
            <TableHead className="text-right">P/L</TableHead>
            <TableHead className="text-right">P/L %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trades.map((trade, idx) => {
            const isWin = (trade.pnl ?? 0) > 0;
            const isOpen = trade.exitTime === null;
            return (
              <TableRow key={`${trade.entryTime}-${idx}`}>
                <TableCell className="font-mono text-muted-foreground">
                  {String(idx + 1).padStart(2, "0")}
                </TableCell>
                <TableCell className="text-xs">{formatTime(trade.entryTime)}</TableCell>
                <TableCell className="text-xs">
                  {isOpen ? (
                    <Badge variant="outline" className="text-xs">
                      Otevřená
                    </Badge>
                  ) : (
                    formatTime(trade.exitTime!)
                  )}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatNumber(trade.entryPrice, 2)}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {trade.exitPrice !== null ? formatNumber(trade.exitPrice, 2) : "—"}
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                  {formatNumber(trade.quantity, 6)}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-mono tabular-nums font-semibold",
                    trade.pnl === null
                      ? "text-muted-foreground"
                      : isWin
                        ? "text-emerald-400"
                        : "text-rose-400",
                  )}
                >
                  {trade.pnl !== null ? formatNumber(trade.pnl, 2) : "—"}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right font-mono tabular-nums",
                    trade.pnlPercent === null
                      ? "text-muted-foreground"
                      : isWin
                        ? "text-emerald-400"
                        : "text-rose-400",
                  )}
                >
                  {trade.pnlPercent !== null ? formatPercent(trade.pnlPercent) : "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
