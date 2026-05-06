import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/candles?symbol=BTCUSDT&interval=1h&limit=1000&startTime=...&endTime=...
 *
 * Proxy k Binance API. Vrací jednu dávku (max 1000 svíček).
 * Klient (lib/binanceApi.ts) volá tento endpoint opakovaně, pokud potřebuje víc.
 */

const BINANCE_API_URL = process.env.BINANCE_API_URL ?? "https://api.binance.com";

const ALLOWED_INTERVALS = new Set([
  "1m", "3m", "5m", "15m", "30m",
  "1h", "2h", "4h", "6h", "8h", "12h",
  "1d", "3d", "1w", "1M",
]);

const MAX_LIMIT = 1000;
const DEFAULT_LIMIT = 500;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const symbol = searchParams.get("symbol")?.toUpperCase() ?? "";
  const interval = searchParams.get("interval") ?? "";
  const limitRaw = searchParams.get("limit");
  const startTimeRaw = searchParams.get("startTime");
  const endTimeRaw = searchParams.get("endTime");

  if (!/^[A-Z0-9]{5,15}$/.test(symbol)) {
    return NextResponse.json(
      { error: "Neplatný symbol. Příklad: BTCUSDT, ETHUSDT." },
      { status: 400 },
    );
  }

  if (!ALLOWED_INTERVALS.has(interval)) {
    return NextResponse.json(
      { error: `Neplatný interval. Povolené: ${[...ALLOWED_INTERVALS].join(", ")}` },
      { status: 400 },
    );
  }

  const limit = Math.min(Math.max(Number(limitRaw) || DEFAULT_LIMIT, 1), MAX_LIMIT);

  // Parsování volitelných časových rozsahů (Unix ms)
  let startTime: number | undefined;
  let endTime: number | undefined;
  if (startTimeRaw !== null) {
    const v = Number(startTimeRaw);
    if (!Number.isFinite(v) || v < 0) {
      return NextResponse.json({ error: "Neplatný startTime." }, { status: 400 });
    }
    startTime = Math.floor(v);
  }
  if (endTimeRaw !== null) {
    const v = Number(endTimeRaw);
    if (!Number.isFinite(v) || v < 0) {
      return NextResponse.json({ error: "Neplatný endTime." }, { status: 400 });
    }
    endTime = Math.floor(v);
  }
  if (startTime !== undefined && endTime !== undefined && startTime >= endTime) {
    return NextResponse.json(
      { error: "startTime musí být menší než endTime." },
      { status: 400 },
    );
  }

  let upstream = `${BINANCE_API_URL}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  if (startTime !== undefined) upstream += `&startTime=${startTime}`;
  if (endTime !== undefined) upstream += `&endTime=${endTime}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    const response = await fetch(upstream, {
      signal: controller.signal,
      headers: { "User-Agent": "trading-bot-edu-project" },
      // Cache na úrovni Next.js fetch — drží data 5 min mezi requesty
      next: { revalidate: 300 },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Binance API chyba: ${response.status} ${response.statusText}` },
        { status: response.status },
      );
    }

    const raw = (await response.json()) as Array<
      [number, string, string, string, string, string, ...unknown[]]
    >;

    const candles = raw.map((row) => ({
      // Lightweight Charts očekává čas v sekundách
      time: Math.floor(row[0] / 1000),
      open: parseFloat(row[1]),
      high: parseFloat(row[2]),
      low: parseFloat(row[3]),
      close: parseFloat(row[4]),
      volume: parseFloat(row[5]),
    }));

    return NextResponse.json(
      { symbol, interval, limit, startTime, endTime, candles },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Timeout — Binance API neodpovědělo včas."
          : error.message
        : "Neznámá chyba při načítání dat.";

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
