import {
  endpoints,
  ListAccountPurchasesRequest,
  CreateAccountRequest,
  CreatePurchaseRequest,
  PurchaseRequest,
  ResolveHoldingAccountPositionRequest,
  PositionLedgerPageRequest,
} from "./endpoints";
import { call, takeEvery, select, put } from "redux-saga/effects";
import { PaginatedEndpointResponse } from "features/api/endpoint";
import { HoldingAccountPositionApi } from "./types";
import { authRequest } from "features/api";
import {
  paginatedSearchParams,
  PaginatedEndpointAction,
  EndpointAction,
} from "features/api/endpoint";
import { APIResponse } from "features/api/request";
import { AccountRequest, HoldingAccount } from "./types";
import { selectors } from "./selectors";
import { actions } from "./actions";
import { PayloadAction } from "@reduxjs/toolkit";

export function* accountsPage({ payload: request }: PaginatedEndpointAction) {
  const searchParams = paginatedSearchParams(request);
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.accounts.list.handleResponse, { request, response });
}

export function* getAccount({
  payload: request,
}: EndpointAction<AccountRequest>) {
  const { id } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/${encodeURIComponent(id)}/`,
    method: "GET",
  });
  yield call(endpoints.accounts.get.handleResponse, { request, response });
}

export function* createAccount({
  payload: request,
}: EndpointAction<CreateAccountRequest>) {
  const { name } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/`,
    method: "POST",
    body: { name },
  });
  yield call(endpoints.accounts.create.handleResponse, { request, response });
}

export function* createAccountPurchase({
  payload: request,
}: EndpointAction<CreatePurchaseRequest>) {
  const { account, ticker, quantity, price, purchasedAt } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/${encodeURIComponent(account)}/create_purchase/`,
    method: "POST",
    body: { account, ticker, quantity, price, purchased_at: purchasedAt },
  });
  yield call(endpoints.accounts.createPurchase.handleResponse, {
    request,
    response,
  });
}

export function* accountPurchasesPage({
  payload: request,
}: PaginatedEndpointAction<ListAccountPurchasesRequest>) {
  const searchParams = paginatedSearchParams(request);

  const { holdingAccountId } = request;
  if (holdingAccountId) {
    searchParams.set("holding_account", holdingAccountId);
  }

  const { tickerSymbol } = request;
  if (tickerSymbol) {
    searchParams.set("ticker", tickerSymbol);
  }

  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_purchases/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.accountPurchases.list.handleResponse, {
    request,
    response,
  });
}

export function* getPurchase({
  payload: request,
}: EndpointAction<PurchaseRequest>) {
  const { id } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_purchases/${encodeURIComponent(id)}/`,
    method: "GET",
  });
  yield call(endpoints.accountPurchases.get.handleResponse, {
    request,
    response,
  });
}

export function* deletePurchase({
  payload: request,
}: EndpointAction<PurchaseRequest>) {
  const { id } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_purchases/${encodeURIComponent(id)}/`,
    method: "DELETE",
  });
  yield call(endpoints.accountPurchases.delete.handleResponse, {
    request,
    response,
  });
}

export function* resolveHoldingAccountPosition({
  payload: request,
}: EndpointAction<ResolveHoldingAccountPositionRequest>) {
  const searchParams = paginatedSearchParams({ page: 1 });
  if (request.holdingAccountId) {
    searchParams.set("holding_account", request.holdingAccountId);
  }
  searchParams.set("ticker", request.tickerSymbol);
  if (request.portfolioId) {
    searchParams.set("portfolio", request.portfolioId);
  }
  const listResponse: APIResponse = yield call(authRequest, {
    path: `/holding_account_positions/?${searchParams.toString()}`,
    method: "GET",
  });
  if (!listResponse.success) {
    yield call(endpoints.holdingAccountPositions.resolve.handleResponse, {
      request,
      response: listResponse,
    });
    return;
  }
  const page =
    listResponse.data as PaginatedEndpointResponse<HoldingAccountPositionApi>;
  const position = page.results[0];
  if (!position) {
    const detail = request.holdingAccountId
      ? "No synced position for this symbol on this account."
      : "No synced position for this symbol in this portfolio.";
    const response: APIResponse = {
      success: false,
      status: 404,
      data: { detail },
    };
    yield call(endpoints.holdingAccountPositions.resolve.handleResponse, {
      request,
      response,
    });
    return;
  }
  const response: APIResponse = { success: true, status: 200, data: position };
  yield call(endpoints.holdingAccountPositions.resolve.handleResponse, {
    request,
    response,
  });
}

export function* positionLedgerPage(
  ledger:
    | typeof endpoints.holdingAccountPositions.actions
    | typeof endpoints.holdingAccountPositions.sales
    | typeof endpoints.holdingAccountPositions.generations
    | typeof endpoints.holdingAccountPositions.availableLots,
  actionPath: string,
  { payload: request }: PaginatedEndpointAction<PositionLedgerPageRequest>,
) {
  const searchParams = paginatedSearchParams(request);
  const { positionId } = request;
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_positions/${encodeURIComponent(positionId)}/${actionPath}/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(ledger.handleResponse, { request, response });
}

export function* positionActionsPage(
  action: PaginatedEndpointAction<PositionLedgerPageRequest>,
) {
  yield call(
    positionLedgerPage,
    endpoints.holdingAccountPositions.actions,
    "actions",
    action,
  );
}

export function* positionSalesPage(
  action: PaginatedEndpointAction<PositionLedgerPageRequest>,
) {
  yield call(
    positionLedgerPage,
    endpoints.holdingAccountPositions.sales,
    "sales",
    action,
  );
}

export function* positionGenerationsPage(
  action: PaginatedEndpointAction<PositionLedgerPageRequest>,
) {
  yield call(
    positionLedgerPage,
    endpoints.holdingAccountPositions.generations,
    "generations",
    action,
  );
}

export function* positionAvailableLotsPage(
  action: PaginatedEndpointAction<PositionLedgerPageRequest>,
) {
  yield call(
    positionLedgerPage,
    endpoints.holdingAccountPositions.availableLots,
    "available_lots",
    action,
  );
}

export function* loadPositionLedger({
  payload: positionId,
}: PayloadAction<string>) {
  const pageRequest = { positionId, page: 1, fetchAll: true };
  yield put(
    endpoints.holdingAccountPositions.actions.actions.fetchPage(pageRequest),
  );
  yield put(
    endpoints.holdingAccountPositions.sales.actions.fetchPage(pageRequest),
  );
  yield put(
    endpoints.holdingAccountPositions.generations.actions.fetchPage(
      pageRequest,
    ),
  );
  yield put(
    endpoints.holdingAccountPositions.availableLots.actions.fetchPage(
      pageRequest,
    ),
  );
}

export function* clearPositionLedger() {
  yield put(endpoints.holdingAccountPositions.actions.actions.clear());
  yield put(endpoints.holdingAccountPositions.sales.actions.clear());
  yield put(endpoints.holdingAccountPositions.generations.actions.clear());
  yield put(endpoints.holdingAccountPositions.availableLots.actions.clear());
}

export function* reloadPurchases({
  payload: accountId,
}: PayloadAction<string | undefined>) {
  let id = accountId;
  if (!id) {
    const account: HoldingAccount | undefined = yield select(
      selectors.accounts.current,
    );
    if (!account) {
      return;
    }

    id = account.id;
  }

  yield put(
    actions.accountPurchases.list.fetchPage({
      holdingAccountId: id,
      fetchAll: true,
    }),
  );
}

export function* sagas() {
  yield takeEvery("holdings.accounts.list/fetchPage", accountsPage);
  yield takeEvery("holdings.accounts.get/request", getAccount);
  yield takeEvery("holdings.accounts.create/request", createAccount);
  yield takeEvery(
    "holdings.accounts.createPurchase/request",
    createAccountPurchase,
  );
  yield takeEvery(
    "holdings.accountPurchases.list/fetchPage",
    accountPurchasesPage,
  );
  yield takeEvery("holdings.accountPurchases.get/request", getPurchase);
  yield takeEvery("holdings.accountPurchases.delete/request", deletePurchase);
  yield takeEvery("holdings.accountPurchases/reload", reloadPurchases);
  yield takeEvery(
    "holdings.holdingAccountPositions.resolve/request",
    resolveHoldingAccountPosition,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions.actions/fetchPage",
    positionActionsPage,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions.sales/fetchPage",
    positionSalesPage,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions.generations/fetchPage",
    positionGenerationsPage,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions.availableLots/fetchPage",
    positionAvailableLotsPage,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions/loadLedger",
    loadPositionLedger,
  );
  yield takeEvery(
    "holdings.holdingAccountPositions/clearLedger",
    clearPositionLedger,
  );
}
