"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Dynamický wrapper pro `Chart` — Lightweight Charts používá `window`
 * a v SSR by selhal. Skeleton se zobrazí při hydrataci.
 */
export const ChartLoader = dynamic(
  () => import("@/components/Chart").then((mod) => mod.Chart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[480px] w-full" />,
  },
);
