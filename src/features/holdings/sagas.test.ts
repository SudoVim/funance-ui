import { describe, it, expect } from "vitest";
import { testSaga } from "redux-saga-test-plan";
import {
  accountsPage,
  getAccount,
  createAccount,
  accountPurchasesPage,
  createAccountPurchase,
  getPurchase,
  deletePurchase,
  reloadPurchases,
  resolveHoldingAccountPosition,
  positionLedgerPage,
  loadPositionLedger,
} from "./sagas";
import { authRequest } from "features/api";
import { endpoints } from "./endpoints";
import { selectors } from "./selectors";

describe("test accountsPage", () => {
  it("fetches a page", () => {
    const request = {};
    const response = {};
    const saga = accountsPage;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/?page=1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.accounts.list.handleResponse, { request, response })
      .next()
      .isDone();
  });
});

describe("test getAccount", () => {
  it("fetches a page", () => {
    const request = { id: "account%id" };
    const response = {};
    const saga = getAccount;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/account%25id/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.accounts.get.handleResponse, { request, response })
      .next()
      .isDone();
  });
});

describe("test createAccount", () => {
  it("fetches a page", () => {
    const request = {
      name: "Account Name",
    };
    const response = {};
    const saga = createAccount;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/",
        method: "POST",
        body: { name: "Account Name" },
      })
      .next(response)
      .call(endpoints.accounts.create.handleResponse, { request, response })
      .next()
      .isDone();
  });
});

describe("test accountPurchasessPage", () => {
  it("fetches a page", () => {
    const request = {};
    const response = {};
    const saga = accountPurchasesPage;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_purchases/?page=1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.accountPurchases.list.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });
  it("fetches a page with optional inputs", () => {
    const request = {
      holdingAccountId: "abc123",
      tickerSymbol: "MSFT",
    };
    const response = {};
    const saga = accountPurchasesPage;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_purchases/?page=1&holding_account=abc123&ticker=MSFT",
        method: "GET",
      })
      .next(response)
      .call(endpoints.accountPurchases.list.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });
});

describe("test createAccountPurchase", () => {
  it("fetches a page", () => {
    const request = {
      account: "account-id",
      ticker: "MSFT",
      quantity: 17,
      price: 1234.56,
      purchasedAt: "2023-08-19",
    };
    const response = {};
    const saga = createAccountPurchase;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/account-id/create_purchase/",
        method: "POST",
        body: {
          account: "account-id",
          ticker: "MSFT",
          quantity: 17,
          price: 1234.56,
          purchased_at: "2023-08-19",
        },
      })
      .next(response)
      .call(endpoints.accounts.createPurchase.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });
});

describe("test getPurchase", () => {
  it("fetches a purchase", () => {
    const request = { id: "purchase%id" };
    const response = {};
    const saga = getPurchase;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_purchases/purchase%25id/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.accountPurchases.get.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });
});

describe("test deletePurchase", () => {
  it("fetches a purchase", () => {
    const request = { id: "purchase%id" };
    const response = {};
    const saga = deletePurchase;
    testSaga(saga, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_purchases/purchase%25id/",
        method: "DELETE",
      })
      .next(response)
      .call(endpoints.accountPurchases.delete.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });
});

describe("test reloadPurchases", () => {
  it("does nothing if no account ID is given and no current account is configured", () => {
    const accountId = undefined;
    const account = undefined;
    const saga = reloadPurchases;
    testSaga(saga, { payload: accountId })
      .next()
      .select(selectors.accounts.current)
      .next(account)
      .isDone();
  });
  it("reloads purchases for the current account", () => {
    const accountId = undefined;
    const account = { id: "account-id" };
    const saga = reloadPurchases;
    testSaga(saga, { payload: accountId })
      .next()
      .select(selectors.accounts.current)
      .next(account)
      .put({
        type: "holdings.accountPurchases.list/fetchPage",
        payload: { holdingAccountId: "account-id", fetchAll: true },
      })
      .next()
      .isDone();
  });
  it("reloads purchases for the given account id", () => {
    const accountId = "account-id";
    const saga = reloadPurchases;
    testSaga(saga, { payload: accountId })
      .next()
      .put({
        type: "holdings.accountPurchases.list/fetchPage",
        payload: { holdingAccountId: "account-id", fetchAll: true },
      })
      .next()
      .isDone();
  });
});

describe("resolveHoldingAccountPosition", () => {
  it("resolves via portfolio and ticker when no holding account", () => {
    const request = {
      tickerSymbol: "AAPL",
      portfolioId: "port-1",
    };
    const apiPosition = { id: "pos-1", ticker_symbol: "AAPL" };
    testSaga(resolveHoldingAccountPosition, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_positions/?page=1&ticker=AAPL&portfolio=port-1",
        method: "GET",
      })
      .next({
        success: true,
        data: { count: 1, results: [apiPosition] },
      })
      .call(endpoints.holdingAccountPositions.resolve.handleResponse, {
        request,
        response: {
          success: true,
          status: 200,
          data: apiPosition,
        },
      })
      .next()
      .isDone();
  });

  it("resolves via holding_account and ticker list filters", () => {
    const request = {
      holdingAccountId: "acct-1",
      tickerSymbol: "AAPL",
      portfolioId: "port-1",
    };
    const apiPosition = { id: "pos-1", ticker_symbol: "AAPL" };
    testSaga(resolveHoldingAccountPosition, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_positions/?page=1&holding_account=acct-1&ticker=AAPL&portfolio=port-1",
        method: "GET",
      })
      .next({
        success: true,
        data: { count: 1, results: [apiPosition] },
      })
      .call(endpoints.holdingAccountPositions.resolve.handleResponse, {
        request,
        response: {
          success: true,
          status: 200,
          data: apiPosition,
        },
      })
      .next()
      .isDone();
  });
});

describe("positionLedgerPage", () => {
  const pageRequest = { payload: { positionId: "pos-1", page: 1 } };
  const response = {};

  it("fetches a ledger subroute", () => {
    testSaga(
      positionLedgerPage,
      endpoints.holdingAccountPositions.actions,
      "actions",
      pageRequest,
    )
      .next()
      .call(authRequest, {
        path: "/holding_account_positions/pos-1/actions/?page=1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.holdingAccountPositions.actions.handleResponse, {
        request: pageRequest.payload,
        response,
      })
      .next()
      .isDone();
  });
});

describe("loadPositionLedger", () => {
  it("loads all four ledger lists", () => {
    testSaga(loadPositionLedger, { payload: "pos-9" })
      .next()
      .put({
        type: "holdings.holdingAccountPositions.actions/fetchPage",
        payload: { positionId: "pos-9", page: 1, fetchAll: true },
      })
      .next()
      .put({
        type: "holdings.holdingAccountPositions.sales/fetchPage",
        payload: { positionId: "pos-9", page: 1, fetchAll: true },
      })
      .next()
      .put({
        type: "holdings.holdingAccountPositions.generations/fetchPage",
        payload: { positionId: "pos-9", page: 1, fetchAll: true },
      })
      .next()
      .put({
        type: "holdings.holdingAccountPositions.availableLots/fetchPage",
        payload: { positionId: "pos-9", page: 1, fetchAll: true },
      })
      .next()
      .isDone();
  });
});
