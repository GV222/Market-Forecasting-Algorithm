import type { Candle } from "@/lib/strategies/types";
import { intervalToMs } from "@/lib/dateRange";

/**
 * Klientská vrstva pro načítání svíček.
 * Voláme vždy jen `/api/candles` — žádná Binance přímo.
 *
 * Podporuje dva režimy:
 *  - `limit`: stáhne posledních N svíček (jedna dávka).
 *  - `startTime` + `endTime`: stáhne rozsah, paginuje po dávkách max 1000.
 */

interface CandlesResponse {
  candles: Candle[];
}

export interface FetchCandlesParams {
  symbol: string;
  interval: string;
  /** Použito jen, když nejsou zadány startTime/endTime. */
  limit?: number;
  /** Začátek rozsahu v unix ms. */
  startTime?: number;
  /** Konec rozsahu v unix ms. */
  endTime?: number;
  retries?: number;
  timeoutMs?: number;
  /** Volá se před každou dávkou (current = 1, 2, …; total = odhad). */
  onProgress?: (current: number, total: number) => void;
}

export interface FetchCandlesResult {
  candles: Candle[];
  /** Pokud paginace selhala uprostřed, dostaneme částečná data + chybu. */
  partialError?: string;
}

const BATCH_SIZE = 1000;
const MAX_BATCHES = 50; // pojistka — max 50 000 svíček

export async function fetchCandles(
  params: FetchCandlesParams,
): Promise<FetchCandlesResult> {
  const {
    symbol, interval,
    limit, startTime, endTime,
    retries = 3, timeoutMs = 12_000,
    onProgress,
  } = params;

  // Režim 1: bez rozsahu — jedna dávka posledních `limit` svíček.
  if (startTime === undefined || endTime === undefined) {
    onProgress?.(1, 1);
    try {
      const candles = await fetchOneBatch({
        symbol, interval, limit: limit ?? 500, retries, timeoutMs,
      });
      return { candles };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(message);
    }
  }

  // Režim 2: paginace přes [startTime, endTime].
  const intervalMs = intervalToMs(interval);
  const totalBatches = Math.max(
    1,
    Math.ceil((endTime - startTime) / (BATCH_SIZE * intervalMs)),
  );

  const all: Candle[] = [];
  let cursor = startTime;
  let batchIndex = 0;

  while (cursor < endTime && batchIndex < MAX_BATCHES) {
    batchIndex++;
    onProgress?.(batchIndex, totalBatches);

    let batch: Candle[];
    try {
      batch = await fetchOneBatch({
        symbol, interval, limit: BATCH_SIZE,
        startTime: cursor, endTime,
        retries, timeoutMs,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Vracíme částečná data — UI ukáže warning a přesto vyrenderuje co máme.
      return {
        candles: dedupByTime(all),
        partialError: `Paginace selhala v dávce ${batchIndex}/${totalBatches}: ${message}`,
      };
    }

    if (batch.length === 0) break;

    all.push(...batch);

    const lastTimeMs = batch[batch.length - 1].time * 1000;
    const nextCursor = lastTimeMs + intervalMs;
    if (nextCursor <= cursor) break; // safety — nejdeme do nekonečna
    if (nextCursor >= endTime) break;
    cursor = nextCursor;

    // Dostali jsme méně, než jsme chtěli → další data už nejsou.
    if (batch.length < BATCH_SIZE) break;
  }

  // Final progress signal — všechny dávky proběhly.
  onProgress?.(batchIndex, batchIndex);

  return { candles: dedupByTime(all) };
}

/** Pomocná — odstraní duplicity podle času (pro jistotu při paginaci). */
function dedupByTime(candles: Candle[]): Candle[] {
  const seen = new Set<number>();
  const out: Candle[] = [];
  for (const c of candles) {
    if (seen.has(c.time)) continue;
    seen.add(c.time);
    out.push(c);
  }
  return out;
}

/** Stáhne jednu dávku — s retry a timeoutem. */
async function fetchOneBatch(args: {
  symbol: string;
  interval: string;
  limit: number;
  startTime?: number;
  endTime?: number;
  retries: number;
  timeoutMs: number;
}): Promise<Candle[]> {
  const { symbol, interval, limit, startTime, endTime, retries, timeoutMs } = args;

  let url = `/api/candles?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(
    interval,
  )}&limit=${limit}`;
  if (startTime !== undefined) url += `&startTime=${startTime}`;
  if (endTime !== undefined) url += `&endTime=${endTime}`;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errorBody.error ?? `HTTP ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as CandlesResponse;
      return Array.isArray(data.candles) ? data.candles : [];
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 200 * 2 ** (attempt - 1)));
      }
    }
  }

  throw new Error(
    `Nepodařilo se načíst dávku po ${retries} pokusech: ${lastError?.message ?? "neznámá chyba"}`,
  );
}

export function closes(candles: Candle[]): number[] {
  return candles.map((c) => c.close);
}
