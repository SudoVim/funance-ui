import { actions } from "features";
import type { Dispatch } from "redux";
import { AllocationHistory } from "features/week/types";
import { FilledPaginatedEndpoint } from "features/api/endpoint/paginated";
import { allocationHistoryPagesStillNeeded } from "./confidenceDelta";

export type ConfidenceHistoryFetchRequest = {
  fund: string;
  ticker: string;
  currentAllocationId: string;
  endpoint: FilledPaginatedEndpoint<AllocationHistory>;
};

/**
 * Dispatches allocation-history page fetches beyond page 1 when deltas need them.
 */
export function dispatchMissingAllocationHistoryPages(
  dispatch: Dispatch,
  {
    fund,
    ticker,
    currentAllocationId,
    endpoint,
  }: ConfidenceHistoryFetchRequest,
): void {
  if (!endpoint.isFilled) {
    return;
  }
  const pages = allocationHistoryPagesStillNeeded({
    count: endpoint.count,
    fund,
    ticker,
    currentAllocationId,
    endpoint,
  });
  for (const page of pages) {
    if (page === 1) {
      continue;
    }
    dispatch(
      actions.week.allocationHistory.list.fetchPage({
        page,
        fund,
        ticker,
      }),
    );
  }
}
