import { AllocationHistory } from "features/week/types";
import {
  FilledPaginatedEndpoint,
  PaginatedEndpoint,
} from "features/api/endpoint/paginated";
import { allocationHistoryKeySuffix } from "./confidenceDelta";

export type ScopedAllocationHistory =
  | { isFilled: false }
  | (FilledPaginatedEndpoint<AllocationHistory> & {
      isFilled: true;
      scopedPages: FilledPaginatedEndpoint<AllocationHistory>["pages"];
    });

/**
 * Narrows the week allocation-history paginated slice to one fund and ticker.
 */
export function selectAllocationHistoryForFundTicker(
  endpoint: PaginatedEndpoint<AllocationHistory>,
  fund: string | undefined,
  ticker: string,
): ScopedAllocationHistory {
  if (!fund || !endpoint.isFilled) {
    return { isFilled: false };
  }
  const suffix = allocationHistoryKeySuffix(fund, ticker);
  const scopedPages: FilledPaginatedEndpoint<AllocationHistory>["pages"] = {};
  for (const [key, page] of Object.entries(endpoint.pages ?? {})) {
    if (key.endsWith(suffix)) {
      scopedPages[key] = page;
    }
  }
  return {
    ...endpoint,
    isFilled: true,
    scopedPages,
    pages: scopedPages,
  };
}
