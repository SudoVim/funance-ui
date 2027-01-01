import { describe, expect, it } from "vitest";
import { testSaga } from "redux-saga-test-plan";
import { authRequest } from "features/api";
import { formatBrokerageHeldQuantity, sumBrokerageHeld } from "./brokerageHeld";
import { documentForm, endpoints, replacementForm } from "./endpoints";
import {
  allocateFromPositions,
  advanceTemplateDca,
  createFundTemplate,
  createFundHoldingsSnapshot,
  retrieveFundHoldingsSnapshot,
  snapshotHoldingsForm,
  syncTemplateTargets,
  applyShareAction,
  applyVersionActions,
  commitPortfolioVersion,
  createNewVersions,
  deleteAllocation,
  listCash,
  listDocuments,
  listAllocationHistory,
  listFundVersions,
  loadTickerCandles,
  listPortfolios,
  loadFundActivity,
  loadRecentActivity,
  loadVersionActivity,
  loadInterest,
  loadTickerActivity,
  listAllOpenPositionsForAccount,
  loadTickerInterest,
  listPositions,
  listVersions,
  retrieveFundVersion,
  retrieveVersion,
  listWeeks,
  loadDrift,
  loadShoppingList,
  parsePositions,
  syncPerformance,
  updateAccountTickers,
  updateAllocation,
  updateCash,
  updateDocument,
  updateFundVersion,
  updatePortfolioTickers,
  updateShoppingListCheck,
  uploadDocument,
} from "./sagas";

const response = { status: 200, success: true, data: {} };

describe("week sagas", () => {
  it("loads portfolio version activity without fund filter", () => {
    const request = { versionId: "v1" };
    testSaga(loadVersionActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/v1/activity/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.versionActivity.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads portfolio version activity with optional fund filter", () => {
    const request = { versionId: "v1", fund: "fund-uuid" };
    testSaga(loadVersionActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/v1/activity/?fund=fund-uuid",
        method: "GET",
      })
      .next(response)
      .call(endpoints.versionActivity.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads portfolio version activity with fund and ticker filters", () => {
    const request = { versionId: "v1", fund: "fund-uuid", ticker: "GLDM" };
    testSaga(loadVersionActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/v1/activity/?fund=fund-uuid&ticker=GLDM",
        method: "GET",
      })
      .next(response)
      .call(endpoints.versionActivity.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads portfolio recent activity with fund and as_of", () => {
    const request = {
      portfolioId: "p1",
      fund: "fund-uuid",
      as_of: "2025-12-31",
    };
    testSaga(loadRecentActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/recent_activity/?as_of=2025-12-31&fund=fund-uuid",
        method: "GET",
      })
      .next(response)
      .call(endpoints.recentActivity.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads one fund's activity", () => {
    const request = { portfolioId: "p1", fundId: "g" };
    testSaga(loadFundActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/funds/g/activity/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundActivity.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("paginates open positions per account for brokerage held", () => {
    const request = {
      portfolioId: "p1",
      fundId: "g",
      symbol: "AAPL",
      holdingAccountIds: ["acct-1"],
    };
    const openPosition = {
      id: "pos-1",
      holding_account: "acct-1",
      ticker_symbol: "AAPL",
      quantity: "100",
      cost_basis: null,
      current_price: null,
      value: null,
    };
    const page1 = {
      success: true,
      status: 200,
      data: {
        count: 2,
        next: "http://localhost:8005/api/v1/holding_account_positions/?page=2&holding_account=acct-1&open=true",
        previous: null,
        results: [openPosition],
      },
    };
    const page2 = {
      success: true,
      status: 200,
      data: {
        count: 2,
        next: null,
        previous: null,
        results: [{ ...openPosition, id: "pos-2", quantity: "50" }],
      },
    };
    testSaga(listAllOpenPositionsForAccount, "acct-1")
      .next()
      .call(authRequest, {
        path: "/holding_account_positions/?page=1&holding_account=acct-1&open=true",
        method: "GET",
      })
      .next(page1)
      .call(authRequest, {
        path: "/holding_account_positions/?page=2&holding_account=acct-1&open=true",
        method: "GET",
      })
      .next(page2)
      .returns({ ok: true, positions: [openPosition, page2.data.results[0]] });
    expect(
      formatBrokerageHeldQuantity(
        sumBrokerageHeld(
          [openPosition, page2.data.results[0]],
          ["acct-1"],
          request.symbol,
        ),
      ),
    ).toEqual("150");
  });

  it("loads one ticker's activity and open-lot yield", () => {
    const request = { portfolioId: "p1", fundId: "g", symbol: "AAPL" };
    testSaga(loadTickerActivity, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/funds/g/tickers/AAPL/activity/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.tickerActivity.handleResponse, { request, response })
      .next()
      .isDone();
    testSaga(loadTickerInterest, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/funds/g/tickers/AAPL/available_interest/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.tickerInterest.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads available interest for one portfolio", () => {
    const request = { id: "p1" };
    testSaga(loadInterest, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/available_interest/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.interest.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists portfolios", () => {
    const request = { page: 1 };
    testSaga(listPortfolios, { payload: request })
      .next()
      .call(authRequest, { path: "/portfolios/?page=1", method: "GET" })
      .next(response)
      .call(endpoints.portfolios.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists cash for one account", () => {
    const request = { holdingAccount: "acct-1" };
    testSaga(listCash, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_cash/?page=1&holding_account=acct-1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.cash.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists open positions", () => {
    const request = { open: true };
    testSaga(listPositions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_positions/?page=1&open=true",
        method: "GET",
      })
      .next(response)
      .call(endpoints.positions.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists versions for a portfolio", () => {
    const request = { portfolio: "port-1" };
    testSaga(listVersions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/?page=1&portfolio=port-1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.versions.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("retrieves one portfolio version", () => {
    const request = { id: "ver-1" };
    testSaga(retrieveVersion, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/ver-1/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.versions.retrieve.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists weeks for a portfolio", () => {
    const request = { portfolio: "port-1" };
    testSaga(listWeeks, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolio_weeks/?page=1&portfolio=port-1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.weeks.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("retrieves one fund version", () => {
    const request = { id: "fv-1" };
    testSaga(retrieveFundVersion, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundVersions.retrieve.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("passes as_of when retrieving a fund version", () => {
    const request = { id: "fv-1", as_of: "2026-12-20" };
    testSaga(retrieveFundVersion, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/?as_of=2026-12-20",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundVersions.retrieve.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("loads one ticker range reading", () => {
    const request = { symbol: "BRK.B", period: "weekly" as const };
    testSaga(loadTickerCandles, { payload: request })
      .next()
      .call(authRequest, {
        path: "/tickers/BRK.B/candles/?period=weekly&limit=1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.tickerCandles.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads a longer candle series when asked", () => {
    const request = {
      symbol: "BRK.B",
      period: "monthly" as const,
      limit: 26,
    };
    testSaga(loadTickerCandles, { payload: request })
      .next()
      .call(authRequest, {
        path: "/tickers/BRK.B/candles/?period=monthly&limit=26",
        method: "GET",
      })
      .next(response)
      .call(endpoints.tickerCandles.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("lists confidence history for one fund and ticker", () => {
    const request = { page: 1, fund: "f-gold", ticker: "GLDM" };
    testSaga(listAllocationHistory, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/?page=1&fund=f-gold&ticker=GLDM",
        method: "GET",
      })
      .next(response)
      .call(endpoints.allocationHistory.list.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("passes as_of when listing allocation history", () => {
    const request = {
      page: 1,
      fund: "f-gold",
      ticker: "GLDM",
      as_of: "2026-12-20",
    };
    testSaga(listAllocationHistory, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/?page=1&fund=f-gold&ticker=GLDM&as_of=2026-12-20",
        method: "GET",
      })
      .next(response)
      .call(endpoints.allocationHistory.list.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("lists fund versions for a portfolio version", () => {
    const request = { portfolioVersion: "ver-1" };
    testSaga(listFundVersions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/?page=1&portfolio_version=ver-1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundVersions.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("passes as_of when listing fund versions", () => {
    const request = { portfolioVersion: "ver-1", as_of: "2026-12-20" };
    testSaga(listFundVersions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/?page=1&portfolio_version=ver-1&as_of=2026-12-20",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundVersions.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("queues a position parse", () => {
    const request = { id: "acct/1" };
    testSaga(parsePositions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/acct%2F1/parse_positions/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.parsePositions.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("queues ticker updates for an account and a portfolio", () => {
    const request = { id: "id-1" };
    testSaga(updateAccountTickers, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_accounts/id-1/update_tickers/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.updateAccountTickers.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(updatePortfolioTickers, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/id-1/update_tickers/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.updatePortfolioTickers.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("queues performance sync and creates a new version", () => {
    const request = { id: "port-1" };
    testSaga(syncPerformance, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/port-1/sync_performance/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.syncPerformance.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(createNewVersions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/port-1/create_new_versions/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.createNewVersions.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(commitPortfolioVersion, { payload: { id: "ver-1" } })
      .next()
      .call(authRequest, {
        path: "/portfolio_versions/ver-1/commit/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.commitPortfolioVersion.handleResponse, {
        request: { id: "ver-1" },
        response,
      })
      .next()
      .isDone();
  });

  it("uploads an activity file as form data", () => {
    const request = {
      holdingAccountId: "acct-1",
      filename: "stock-transactions-2026.csv",
      content: "Run Date,Action\n",
    };
    const formData = documentForm(request);
    expect(formData.get("holding_account")).toEqual("acct-1");
    expect(formData.get("document_type")).toEqual("activity");
    expect(formData.get("document")).toBeInstanceOf(File);
    testSaga(uploadDocument, { payload: request })
      .next()
      .call(documentForm, request)
      .next(formData)
      .call(authRequest, {
        path: "/holding_account_documents/",
        method: "POST",
        formData,
      })
      .next(response)
      .call(endpoints.actions.uploadDocument.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("lists activity documents for one account", () => {
    const request = { page: 1, holdingAccount: "acct-1" };
    testSaga(listDocuments, { payload: request })
      .next()
      .call(authRequest, {
        path: "/holding_account_documents/?page=1&holding_account=acct-1",
        method: "GET",
      })
      .next(response)
      .call(endpoints.documents.list.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("replaces an activity file", () => {
    const request = {
      id: "doc-1",
      filename: "history-2026.csv",
      content: "Run Date,Action\n",
    };
    const formData = replacementForm(request);
    expect(formData.get("holding_account")).toBeNull();
    expect(formData.get("document")).toBeInstanceOf(File);
    testSaga(updateDocument, { payload: request })
      .next()
      .call(replacementForm, request)
      .next(formData)
      .call(authRequest, {
        path: "/holding_account_documents/doc-1/",
        method: "PATCH",
        formData,
      })
      .next(response)
      .call(endpoints.actions.updateDocument.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("patches cash and allocation edits", () => {
    const cash = { id: "cash-1", total: "10.0000" };
    testSaga(updateCash, { payload: cash })
      .next()
      .call(authRequest, {
        path: "/holding_account_cash/cash-1/",
        method: "PATCH",
        body: { total: "10.0000" },
      })
      .next(response)
      .call(endpoints.actions.updateCash.handleResponse, {
        request: cash,
        response,
      })
      .next()
      .isDone();

    const allocation = {
      id: "alloc-1",
      weekly_confidence: 80,
      monthly_confidence: 60,
      quarterly_confidence: 40,
      version_action: "BUY",
      modify_shares: 3,
    };
    testSaga(updateAllocation, { payload: allocation })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/alloc-1/",
        method: "PATCH",
        body: {
          weekly_confidence: 80,
          monthly_confidence: 60,
          quarterly_confidence: 40,
          version_action: "BUY",
          modify_shares: 3,
        },
      })
      .next(response)
      .call(endpoints.actions.updateAllocation.handleResponse, {
        request: allocation,
        response,
      })
      .next()
      .isDone();

    const confidence = {
      id: "alloc-1",
      weekly_confidence: 75,
      monthly_confidence: 50,
      quarterly_confidence: 25,
    };
    testSaga(updateAllocation, { payload: confidence })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/alloc-1/",
        method: "PATCH",
        body: {
          weekly_confidence: 75,
          monthly_confidence: 50,
          quarterly_confidence: 25,
        },
      })
      .next(response)
      .call(endpoints.actions.updateAllocation.handleResponse, {
        request: confidence,
        response,
      })
      .next()
      .isDone();

    const plan = {
      id: "alloc-1",
      version_action: "SELL_REMOVE_SHARES",
      modify_shares: 7,
    };
    testSaga(updateAllocation, { payload: plan })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/alloc-1/",
        method: "PATCH",
        body: {
          version_action: "SELL_REMOVE_SHARES",
          modify_shares: 7,
        },
      })
      .next(response)
      .call(endpoints.actions.updateAllocation.handleResponse, {
        request: plan,
        response,
      })
      .next()
      .isDone();

    const fundVersion = {
      id: "fv-1",
      version_action: "ADD",
      modify_shares: 25,
    };
    testSaga(updateFundVersion, { payload: fundVersion })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/",
        method: "PATCH",
        body: { version_action: "ADD", modify_shares: 25 },
      })
      .next(response)
      .call(endpoints.actions.updateFundVersion.handleResponse, {
        request: fundVersion,
        response,
      })
      .next()
      .isDone();

    const withShares = {
      id: "fv-1",
      version_action: "HOLD",
      modify_shares: 0,
      portfolio_shares: 1200,
    };
    testSaga(updateFundVersion, { payload: withShares })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/",
        method: "PATCH",
        body: {
          version_action: "HOLD",
          modify_shares: 0,
          portfolio_shares: 1200,
        },
      })
      .next(response)
      .call(endpoints.actions.updateFundVersion.handleResponse, {
        request: withShares,
        response,
      })
      .next()
      .isDone();
  });

  it("posts fund template target sync and DCA glide", () => {
    const request = { id: "fv-1" };
    testSaga(syncTemplateTargets, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/sync_template_targets/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.syncTemplateTargets.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(advanceTemplateDca, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/advance_template_dca/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.advanceTemplateDca.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("creates a fund template", () => {
    const request = {
      name: "Sleeve",
      derived_fund: "f-derived",
      source_type: "internal_fund" as const,
      source_fund: "f-source",
      template_shift_percentage: 15,
    };
    testSaga(createFundTemplate, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_templates/",
        method: "POST",
        body: {
          name: "Sleeve",
          derived_fund: "f-derived",
          source_type: "internal_fund",
          source_fund: "f-source",
          template_shift_percentage: 15,
        },
      })
      .next(response)
      .call(endpoints.actions.createFundTemplate.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("creates a holdings snapshot with JSON and attaches external template", () => {
    const request = {
      derived_fund: "f-derived",
      name: "QQQ",
      as_of_date: "2026-01-15",
      holdings: [{ symbol: "AAPL", weight: "1" }],
      attachTemplate: {
        templateName: "From QQQ",
        template_shift_percentage: 10,
      },
    };
    const snapshotOk = {
      ...response,
      success: true,
      data: { id: "snap-1" },
    };
    testSaga(createFundHoldingsSnapshot, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_holdings_snapshots/",
        method: "POST",
        body: {
          name: "QQQ",
          as_of_date: "2026-01-15",
          holdings: [{ symbol: "AAPL", weight: "1" }],
        },
      })
      .next(snapshotOk)
      .call(endpoints.actions.createFundHoldingsSnapshot.handleResponse, {
        request,
        response: snapshotOk,
      })
      .next()
      .call(authRequest, {
        path: "/fund_templates/",
        method: "POST",
        body: {
          name: "From QQQ",
          derived_fund: "f-derived",
          source_type: "external_snapshot",
          holdings_snapshot: "snap-1",
          template_shift_percentage: 10,
        },
      })
      .next(response)
      .call(endpoints.actions.createFundTemplate.handleResponse, {
        request: {
          name: "From QQQ",
          derived_fund: "f-derived",
          source_type: "external_snapshot",
          holdings_snapshot: "snap-1",
          template_shift_percentage: 10,
        },
        response,
      })
      .next()
      .isDone();
  });

  it("creates a holdings snapshot via CSV import and attaches external template", () => {
    const csvFile = new File(["symbol,weight\nAAPL,1"], "weights.csv", {
      type: "text/csv",
    });
    const request = {
      derived_fund: "f-derived",
      name: "CSV bench",
      as_of_date: "2026-01-01",
      csvFile,
      attachTemplate: {
        templateName: "From CSV",
        template_shift_percentage: 15,
      },
    };
    const snapshotMetaOk = {
      ...response,
      success: true,
      data: { id: "snap-csv" },
    };
    const snapshotImportOk = {
      ...response,
      success: true,
      data: { id: "snap-csv", name: "CSV bench", holdings_rows: [] },
    };
    const importFormData = snapshotHoldingsForm(csvFile);
    testSaga(createFundHoldingsSnapshot, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_holdings_snapshots/",
        method: "POST",
        body: {
          name: "CSV bench",
          as_of_date: "2026-01-01",
        },
      })
      .next(snapshotMetaOk)
      .call(snapshotHoldingsForm, csvFile)
      .next(importFormData)
      .call(authRequest, {
        path: "/fund_holdings_snapshots/snap-csv/import_holdings/",
        method: "POST",
        formData: importFormData,
      })
      .next(snapshotImportOk)
      .call(endpoints.actions.createFundHoldingsSnapshot.handleResponse, {
        request,
        response: snapshotImportOk,
      })
      .next()
      .call(authRequest, {
        path: "/fund_templates/",
        method: "POST",
        body: {
          name: "From CSV",
          derived_fund: "f-derived",
          source_type: "external_snapshot",
          holdings_snapshot: "snap-csv",
          template_shift_percentage: 15,
        },
      })
      .next(response)
      .call(endpoints.actions.createFundTemplate.handleResponse, {
        request: {
          name: "From CSV",
          derived_fund: "f-derived",
          source_type: "external_snapshot",
          holdings_snapshot: "snap-csv",
          template_shift_percentage: 15,
        },
        response,
      })
      .next()
      .isDone();
  });

  it("retrieves a holdings snapshot", () => {
    const request = { id: "snap-1" };
    testSaga(retrieveFundHoldingsSnapshot, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_holdings_snapshots/snap-1/",
        method: "GET",
      })
      .next(response)
      .call(endpoints.fundHoldingsSnapshots.retrieve.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("applies fund and allocation actions", () => {
    const request = { id: "fv-1" };
    testSaga(applyShareAction, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/apply_portfolio_share_action/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.applyShareAction.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(applyVersionActions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/apply_version_actions/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.applyVersionActions.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
    testSaga(allocateFromPositions, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_versions/fv-1/allocate_from_positions/",
        method: "POST",
      })
      .next(response)
      .call(endpoints.actions.allocateFromPositions.handleResponse, {
        request,
        response,
      })
      .next()
      .isDone();
  });

  it("loads one portfolio drift report", () => {
    const request = {
      id: "p1",
      basis: "holdings_vs_planning" as const,
      as_of: "2026-12-20",
      absolute_band_pct: "5",
    };
    testSaga(loadDrift, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/drift/?basis=holdings_vs_planning&as_of=2026-12-20&absolute_band_pct=5",
        method: "GET",
      })
      .next(response)
      .call(endpoints.drift.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("loads one portfolio shopping list", () => {
    const request = { id: "p1", threshold: "200", as_of: "2026-12-20" };
    testSaga(loadShoppingList, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/shopping_list/?threshold=200&as_of=2026-12-20",
        method: "GET",
      })
      .next(response)
      .call(endpoints.shoppingList.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("saves one shopping list check", () => {
    const request = {
      id: "p1",
      portfolio_version: "v-now",
      ticker: "AAPL",
      side: "SELL" as const,
      checked: true,
      sequence: 1,
    };
    testSaga(updateShoppingListCheck, { payload: request })
      .next()
      .call(authRequest, {
        path: "/portfolios/p1/shopping_list/checks/",
        method: "PUT",
        body: {
          portfolio_version: "v-now",
          ticker: "AAPL",
          side: "SELL",
          checked: true,
        },
      })
      .next(response)
      .call(endpoints.shoppingListCheck.handleResponse, { request, response })
      .next()
      .isDone();
  });

  it("deletes one fund version allocation", () => {
    const request = { id: "alloc-1" };
    const deleted = { status: 204, success: true };
    testSaga(deleteAllocation, { payload: request })
      .next()
      .call(authRequest, {
        path: "/fund_version_allocations/alloc-1/",
        method: "DELETE",
      })
      .next(deleted)
      .call(endpoints.actions.deleteAllocation.handleResponse, {
        request,
        response: deleted,
      })
      .next()
      .isDone();
  });
});
