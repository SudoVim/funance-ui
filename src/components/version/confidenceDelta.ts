import type { Tone } from "components/dashboard/Figure";
import { AllocationHistory } from "features/week/types";
import { FilledPaginatedEndpoint } from "features/api/endpoint/paginated";
import { pageResults } from "components/week/format";

/** Page size for `GET /api/v1/fund_version_allocations/` (funance default). */
export const ALLOCATION_HISTORY_PAGE_SIZE = 100;

export type ConfidenceCadence = "weekly" | "monthly" | "quarterly";

export type ConfidenceCadenceDeltas = Record<ConfidenceCadence, number | null>;

/**
 * Cache key suffix for one fund and ticker in the allocation-history paginated store.
 */
export function allocationHistoryKeySuffix(
  fund: string,
  ticker: string,
): string {
  return `:${fund}:${ticker}`;
}

/**
 * Merges every loaded allocation-history page for one fund and ticker, oldest to newest.
 * Duplicate ids (from overlapping fetches) are dropped, keeping the first occurrence.
 */
export function mergeAllocationHistoryPages(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  fund: string,
  ticker: string,
): AllocationHistory[] {
  const suffix = allocationHistoryKeySuffix(fund, ticker);
  const entries: { page: number; results: AllocationHistory[] }[] = [];
  for (const [key, pageEndpoint] of Object.entries(endpoint.pages ?? {})) {
    if (!key.endsWith(suffix)) {
      continue;
    }
    const page = Number(key.split(":")[0]);
    if (!Number.isFinite(page)) {
      continue;
    }
    entries.push({
      page,
      results: pageResults(pageEndpoint),
    });
  }
  entries.sort((left, right) => left.page - right.page);
  const seen = new Set<string>();
  const merged: AllocationHistory[] = [];
  for (const entry of entries) {
    for (const row of entry.results) {
      if (seen.has(row.id)) {
        continue;
      }
      seen.add(row.id);
      merged.push(row);
    }
  }
  return merged;
}

/**
 * When the current allocation is not on page 1 and `count` exceeds the first page,
 * returns the last DRF page number to load. Otherwise returns null.
 */
export function allocationHistoryTailPage(
  count: number,
  pageSize = ALLOCATION_HISTORY_PAGE_SIZE,
): number | null {
  if (count <= pageSize) {
    return null;
  }
  return Math.ceil(count / pageSize);
}

/**
 * Finds the allocation-history row immediately before `currentId` in API order
 * (oldest to newest). Returns null when `currentId` is absent or is the first row.
 */
export function previousAllocationHistoryRow(
  history: AllocationHistory[],
  currentId: string,
): AllocationHistory | null {
  const index = history.findIndex((row) => row.id === currentId);
  if (index <= 0) {
    return null;
  }
  return history[index - 1];
}

/**
 * Per-cadence integer change from the prior history row to the current values.
 * Each entry is `current - previous`, or null when there is no prior row.
 */
export function confidenceCadenceDeltas(
  previous: AllocationHistory | null,
  current: Pick<
    AllocationHistory,
    "weekly_confidence" | "monthly_confidence" | "quarterly_confidence"
  >,
): ConfidenceCadenceDeltas {
  if (!previous) {
    return { weekly: null, monthly: null, quarterly: null };
  }
  return {
    weekly: current.weekly_confidence - previous.weekly_confidence,
    monthly: current.monthly_confidence - previous.monthly_confidence,
    quarterly: current.quarterly_confidence - previous.quarterly_confidence,
  };
}

/**
 * Formats one cadence delta for display: +N, −N, = (unchanged), or — (no prior version).
 */
export function formatConfidenceDelta(change: number | null): string {
  if (change == null) {
    return "—";
  }
  if (change === 0) {
    return "=";
  }
  if (change > 0) {
    return `+${change}`;
  }
  return `−${Math.abs(change)}`;
}

/**
 * Maps a cadence delta to figure tone: higher confidence is "up", lower is "down".
 */
export function confidenceDeltaTone(change: number | null): Tone {
  if (change == null || change === 0) {
    return "flat";
  }
  return change > 0 ? "up" : "down";
}
