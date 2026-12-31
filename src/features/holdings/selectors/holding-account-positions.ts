import { createSelector } from "@reduxjs/toolkit";
import { State } from "features/types";
import { PageEndpoint, PaginatedEndpoint } from "features/api/endpoint";
import { endpoints, ResolveHoldingAccountPositionRequest } from "../endpoints";
import {
  HoldingAccountPositionAction,
  HoldingAccountPositionAvailableLot,
  HoldingAccountPositionGeneration,
  HoldingAccountPositionSale,
} from "../types";

function collectPaginatedRows<P>(
  endpoint: PaginatedEndpoint<P>,
  getPage: (
    state: PaginatedEndpoint<P>,
    request: { page: number },
  ) => PageEndpoint<P>,
): P[] {
  if (!endpoint.isFilled || endpoint.next) {
    return [];
  }
  let page = 1;
  const rows: P[] = [];
  while (true) {
    const pageEndpoint = getPage(endpoint, { page });
    if (!pageEndpoint.isFilled || !pageEndpoint.success) {
      break;
    }
    rows.push(...pageEndpoint.data.results);
    page++;
  }
  return rows;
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
  },
};
