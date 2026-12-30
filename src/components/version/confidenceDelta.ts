import type { Tone } from "components/dashboard/Figure";
import { AllocationHistory } from "features/week/types";
import {
  FilledPaginatedEndpoint,
  PageEndpoint,
} from "features/api/endpoint/paginated";
import { pageResults } from "components/week/format";

/** Page size for `GET /api/v1/fund_version_allocations/` (funance default). */
export const ALLOCATION_HISTORY_PAGE_SIZE = 100;

export type ConfidenceCadence = "weekly" | "monthly" | "quarterly";

export type ConfidenceCadenceDeltas = Record<ConfidenceCadence, number | null>;

export type AllocationHistoryPageLocation = {
  page: number;
  indexInPage: number;
  row: AllocationHistory;
};

/**
 * Cache key suffix for one fund and ticker in the allocation-history paginated store.
 */
export function allocationHistoryKeySuffix(
  fund: string,
  ticker: string,
): string {
  return `:${fund}:${ticker}`;
}

export function allocationHistoryPageKey(
  page: number,
  fund: string,
  ticker: string,
): string {
  return `${page}${allocationHistoryKeySuffix(fund, ticker)}`;
}

function pageEndpoint(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  page: number,
  fund: string,
  ticker: string,
): PageEndpoint<AllocationHistory> | undefined {
  return endpoint.pages?.[allocationHistoryPageKey(page, fund, ticker)];
}

/**
 * True when a numbered history page for this fund and ticker has a filled response.
 */
export function isAllocationHistoryPageLoaded(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  page: number,
  fund: string,
  ticker: string,
): boolean {
  return Boolean(pageEndpoint(endpoint, page, fund, ticker)?.isFilled);
}

/**
 * Locates one allocation row on a loaded numbered page, if present.
 */
export function locateAllocationOnPage(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  page: number,
  fund: string,
  ticker: string,
  allocationId: string,
): AllocationHistoryPageLocation | null {
  const loaded = pageEndpoint(endpoint, page, fund, ticker);
  if (!loaded?.isFilled || !loaded.success || !loaded.data) {
    return null;
  }
  const indexInPage = loaded.data.results.findIndex(
    (row) => row.id === allocationId,
  );
  if (indexInPage < 0) {
    return null;
  }
  return {
    page,
    indexInPage,
    row: loaded.data.results[indexInPage],
  };
}

/**
 * Searches every loaded page for this fund and ticker (in page order).
 */
export function locateAllocationInLoadedPages(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  fund: string,
  ticker: string,
  allocationId: string,
): AllocationHistoryPageLocation | null {
  const suffix = allocationHistoryKeySuffix(fund, ticker);
  const pageNumbers = Object.keys(endpoint.pages ?? {})
    .filter((key) => key.endsWith(suffix))
    .map((key) => Number(key.split(":")[0]))
    .filter((page) => Number.isFinite(page))
    .sort((left, right) => left - right);
  for (const page of pageNumbers) {
    const found = locateAllocationOnPage(
      endpoint,
      page,
      fund,
      ticker,
      allocationId,
    );
    if (found) {
      return found;
    }
  }
  return null;
}

/**
 * Last DRF page number for a `count` at the given page size.
 */
export function allocationHistoryLastPage(
  count: number,
  pageSize = ALLOCATION_HISTORY_PAGE_SIZE,
): number {
  return Math.max(1, Math.ceil(count / pageSize));
}

/**
 * Page numbers that still need loading so deltas can resolve the true predecessor.
 * Always includes page 1 when missing. When the current row is not on page 1,
 * loads the last page next; when the current row is first on its page, also
 * loads the page before it (covers 3+ page chains).
 */
export function allocationHistoryPagesStillNeeded({
  count,
  fund,
  ticker,
  currentAllocationId,
  endpoint,
  pageSize = ALLOCATION_HISTORY_PAGE_SIZE,
}: {
  count: number;
  fund: string;
  ticker: string;
  currentAllocationId: string;
  endpoint: FilledPaginatedEndpoint<AllocationHistory>;
  pageSize?: number;
}): number[] {
  const needed: number[] = [];
  const lastPage = allocationHistoryLastPage(count, pageSize);

  if (!isAllocationHistoryPageLoaded(endpoint, 1, fund, ticker)) {
    needed.push(1);
  }

  if (count <= pageSize) {
    return needed;
  }

  const located = locateAllocationInLoadedPages(
    endpoint,
    fund,
    ticker,
    currentAllocationId,
  );

  if (located) {
    if (
      located.indexInPage === 0 &&
      located.page > 1 &&
      !isAllocationHistoryPageLoaded(endpoint, located.page - 1, fund, ticker)
    ) {
      needed.push(located.page - 1);
    }
    return needed;
  }

  if (!isAllocationHistoryPageLoaded(endpoint, lastPage, fund, ticker)) {
    needed.push(lastPage);
  }

  return needed;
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
  for (const [key, pageEndpointValue] of Object.entries(endpoint.pages ?? {})) {
    if (!key.endsWith(suffix)) {
      continue;
    }
    const page = Number(key.split(":")[0]);
    if (!Number.isFinite(page)) {
      continue;
    }
    entries.push({
      page,
      results: pageResults(pageEndpointValue),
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
 * Finds the allocation-history row immediately before `currentId` in API order.
 * Uses per-page data so gaps between loaded pages do not produce a false predecessor.
 */
export function previousAllocationHistoryRow(
  endpoint: FilledPaginatedEndpoint<AllocationHistory>,
  fund: string,
  ticker: string,
  currentId: string,
): AllocationHistory | null {
  const located = locateAllocationInLoadedPages(
    endpoint,
    fund,
    ticker,
    currentId,
  );
  if (!located) {
    return null;
  }
  if (located.indexInPage > 0) {
    const page = pageEndpoint(endpoint, located.page, fund, ticker);
    if (!page?.isFilled || !page.success || !page.data) {
      return null;
    }
    return page.data.results[located.indexInPage - 1];
  }
  if (located.page <= 1) {
    return null;
  }
  const previousPage = pageEndpoint(endpoint, located.page - 1, fund, ticker);
  if (!previousPage?.isFilled || !previousPage.success || !previousPage.data) {
    return null;
  }
  const { results } = previousPage.data;
  if (results.length === 0) {
    return null;
  }
  return results[results.length - 1];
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

function parseConfidenceDecimal(
  value: string | null | undefined,
): number | null {
  if (value == null || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Change in rolled-up confidence from the prior portfolio version, in percentage points.
 * Returns null when `previous` is null (no parent row), not when the change is zero.
 */
export function rolledUpConfidenceDeltaPoints(
  current: string | null | undefined,
  previous: string | null | undefined,
): number | null {
  if (previous == null) {
    return null;
  }
  const currentValue = parseConfidenceDecimal(current);
  const previousValue = parseConfidenceDecimal(previous);
  if (currentValue == null || previousValue == null) {
    return null;
  }
  const points = (currentValue - previousValue) * 100;
  const rounded = Math.round(points * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Formats a rolled-up confidence delta in percentage points (+N, −N, =, or —).
 */
export function formatRolledUpConfidenceDelta(change: number | null): string {
  if (change == null) {
    return "—";
  }
  if (change === 0) {
    return "=";
  }
  const abs = Math.abs(change);
  const text = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
  return change > 0 ? `+${text}` : `−${text}`;
}
