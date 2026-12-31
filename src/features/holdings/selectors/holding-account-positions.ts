import { createSelector } from "@reduxjs/toolkit";
import { State } from "features/types";
import {
  FilledPaginatedEndpoint,
  PageEndpoint,
  PaginatedEndpoint,
} from "features/api/endpoint";
import { endpoints, ResolveHoldingAccountPositionRequest } from "../endpoints";
import {
  HoldingAccountPositionAction,
  HoldingAccountPositionAvailableLot,
  HoldingAccountPositionGeneration,
  HoldingAccountPositionSale,
} from "../types";

function positionIdFromLedgerPages(
  pages: FilledPaginatedEndpoint<unknown>["pages"] | undefined,
): string | undefined {
  const firstKey = Object.keys(pages ?? {})[0];
  if (!firstKey) {
    return undefined;
  }
  const colon = firstKey.indexOf(":");
  if (colon === -1) {
    return undefined;
  }
  return firstKey.slice(0, colon);
}

function collectPaginatedRows<P>(
  endpoint: PaginatedEndpoint<P>,
  getPage: (
    state: PaginatedEndpoint<P>,
    request: { positionId: string; page: number },
  ) => PageEndpoint<P>,
): P[] {
  if (!endpoint.isFilled) {
    return [];
  }
  const filled: FilledPaginatedEndpoint<P> = endpoint;
  if (filled.next) {
    return [];
  }
  const positionId = positionIdFromLedgerPages(filled.pages);
  if (!positionId) {
    return [];
  }
  let page = 1;
  const rows: P[] = [];
  while (true) {
    const pageEndpoint = getPage(endpoint, { positionId, page });
    if (!pageEndpoint.isFilled || !pageEndpoint.success) {
      break;
    }
    rows.push(...pageEndpoint.data.results);
    page++;
  }
  return rows;
}

export function ledgerEndpointPending(
  endpoint: PaginatedEndpoint<unknown>,
): boolean {
  if (endpoint.isEmpty) {
    return true;
  }
  if (!endpoint.isFilled) {
    return endpoint.isLoading;
  }
  const filled: FilledPaginatedEndpoint<unknown> = endpoint;
  if (filled.errorData) {
    return false;
  }
  if (filled.next) {
    return true;
  }
  for (const page of Object.values(filled.pages ?? {})) {
    if (page.isLoading) {
      return true;
    }
  }
  return false;
}

export function getResolveRequest(
  state: State,
  request: ResolveHoldingAccountPositionRequest,
) {
  return endpoints.holdingAccountPositions.resolve.getEndpoint(
    state.holdings.holdingAccountPositions.resolve,
    request,
  );
}

const getActionsEndpoint = (state: State) =>
  state.holdings.holdingAccountPositions.actions;

const getSalesEndpoint = (state: State) =>
  state.holdings.holdingAccountPositions.sales;

const getGenerationsEndpoint = (state: State) =>
  state.holdings.holdingAccountPositions.generations;

const getAvailableLotsEndpoint = (state: State) =>
  state.holdings.holdingAccountPositions.availableLots;

export const getLedgerActions = createSelector(
  getActionsEndpoint,
  (endpoint): HoldingAccountPositionAction[] =>
    collectPaginatedRows(endpoint, (state, request) =>
      endpoints.holdingAccountPositions.actions.getPage(state, request),
    ),
);

export const getLedgerSales = createSelector(
  getSalesEndpoint,
  (endpoint): HoldingAccountPositionSale[] =>
    collectPaginatedRows(endpoint, (state, request) =>
      endpoints.holdingAccountPositions.sales.getPage(state, request),
    ),
);

export const getLedgerGenerations = createSelector(
  getGenerationsEndpoint,
  (endpoint): HoldingAccountPositionGeneration[] =>
    collectPaginatedRows(endpoint, (state, request) =>
      endpoints.holdingAccountPositions.generations.getPage(state, request),
    ),
);

export const getLedgerAvailableLots = createSelector(
  getAvailableLotsEndpoint,
  (endpoint): HoldingAccountPositionAvailableLot[] =>
    collectPaginatedRows(endpoint, (state, request) =>
      endpoints.holdingAccountPositions.availableLots.getPage(state, request),
    ),
);

export const selectors = {
  resolve: (request: ResolveHoldingAccountPositionRequest) => (state: State) =>
    getResolveRequest(state, request),
  ledger: {
    actions: getLedgerActions,
    sales: getLedgerSales,
    generations: getLedgerGenerations,
    availableLots: getLedgerAvailableLots,
    actionsEndpoint: getActionsEndpoint,
    salesEndpoint: getSalesEndpoint,
    generationsEndpoint: getGenerationsEndpoint,
    availableLotsEndpoint: getAvailableLotsEndpoint,
    isPending: ledgerEndpointPending,
  },
};
