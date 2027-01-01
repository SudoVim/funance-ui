import { call, takeEvery } from "redux-saga/effects";
import { authRequest } from "features/api";
import {
  EndpointAction,
  PaginatedEndpointAction,
  paginatedSearchParams,
} from "features/api/endpoint";
import { APIResponse } from "features/api/request";
import { Position } from "./types";
import { PaginatedEndpointResponse } from "features/api/endpoint/paginated";
import { formatBrokerageHeldQuantity, sumBrokerageHeld } from "./brokerageHeld";
import {
  documentForm,
  endpoints,
  FilteredPageRequest,
  FundActivityRequest,
  IdRequest,
  RecentActivityRequest,
  VersionActivityRequest,
  TickerCandlesRequest,
  TickerBrokerageHeldRequest,
  TickerRequest,
  replacementForm,
  UpdateAllocationRequest,
  UpdateCashRequest,
  UpdateDocumentRequest,
  DriftRequest,
  ShoppingListCheckRequest,
  ShoppingListRequest,
  CreateFundTemplateRequest,
  CreateFundHoldingsSnapshotRequest,
  UpdateFundVersionRequest,
  UploadDocumentRequest,
} from "./endpoints";

export function* loadFundActivity({
  payload: request,
}: EndpointAction<FundActivityRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.portfolioId)}/funds/${encodeURIComponent(request.fundId)}/activity/`,
    method: "GET",
  });
  yield call(endpoints.fundActivity.handleResponse, { request, response });
}

export function* loadVersionActivity({
  payload: request,
}: EndpointAction<VersionActivityRequest>) {
  const searchParams = new URLSearchParams();
  if (request.fund) {
    searchParams.set("fund", request.fund);
  }
  if (request.ticker) {
    searchParams.set("ticker", request.ticker);
  }
  const query = searchParams.toString();
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolio_versions/${encodeURIComponent(request.versionId)}/activity/${query ? `?${query}` : ""}`,
    method: "GET",
  });
  yield call(endpoints.versionActivity.handleResponse, { request, response });
}

export function* loadRecentActivity({
  payload: request,
}: EndpointAction<RecentActivityRequest>) {
  const searchParams = new URLSearchParams();
  searchParams.set("as_of", request.as_of);
  if (request.fund) {
    searchParams.set("fund", request.fund);
  }
  if (request.ticker) {
    searchParams.set("ticker", request.ticker);
  }
  const query = searchParams.toString();
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.portfolioId)}/recent_activity/?${query}`,
    method: "GET",
  });
  yield call(endpoints.recentActivity.handleResponse, { request, response });
}

export function* loadTickerActivity({
  payload: request,
}: EndpointAction<TickerRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.portfolioId)}/funds/${encodeURIComponent(request.fundId)}/tickers/${encodeURIComponent(request.symbol)}/activity/`,
    method: "GET",
  });
  yield call(endpoints.tickerActivity.handleResponse, { request, response });
}

export function* listAllOpenPositionsForAccount(holdingAccount: string) {
  const positions: Position[] = [];
  let request: FilteredPageRequest = { page: 1, holdingAccount, open: true };
  while (true) {
    const searchParams = paginatedSearchParams(request);
    searchParams.set("holding_account", holdingAccount);
    searchParams.set("open", "true");
    const response: APIResponse = yield call(authRequest, {
      path: `/holding_account_positions/?${searchParams.toString()}`,
      method: "GET",
    });
    if (!response.success) {
      return { ok: false as const, response };
    }
    const page = response.data as PaginatedEndpointResponse<Position>;
    positions.push(...page.results);
    if (!page.next) {
      return { ok: true as const, positions };
    }
    request = { ...request, url: page.next };
  }
}

export function* loadTickerBrokerageHeld({
  payload: request,
}: EndpointAction<TickerBrokerageHeldRequest>) {
  let total = 0;
  for (const holdingAccount of request.holdingAccountIds) {
    const result: {
      ok: boolean;
      positions?: Position[];
      response?: APIResponse;
    } = yield call(listAllOpenPositionsForAccount, holdingAccount);
    if (!result.ok) {
      yield call(endpoints.tickerBrokerageHeld.handleResponse, {
        request,
        response: result.response!,
      });
      return;
    }
    total += sumBrokerageHeld(
      result.positions!,
      [holdingAccount],
      request.symbol,
    );
  }
  const response: APIResponse = {
    success: true,
    status: 200,
    data: { quantity: formatBrokerageHeldQuantity(total) },
  };
  yield call(endpoints.tickerBrokerageHeld.handleResponse, {
    request,
    response,
  });
}

export function* loadTickerInterest({
  payload: request,
}: EndpointAction<TickerRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.portfolioId)}/funds/${encodeURIComponent(request.fundId)}/tickers/${encodeURIComponent(request.symbol)}/available_interest/`,
    method: "GET",
  });
  yield call(endpoints.tickerInterest.handleResponse, { request, response });
}

export function* loadInterest({ payload: request }: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/available_interest/`,
    method: "GET",
  });
  yield call(endpoints.interest.handleResponse, { request, response });
}

export function* listPortfolios({ payload: request }: PaginatedEndpointAction) {
  const searchParams = paginatedSearchParams(request);
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.portfolios.list.handleResponse, { request, response });
}

export function* listCash({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.holdingAccount) {
    searchParams.set("holding_account", request.holdingAccount);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_cash/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.cash.list.handleResponse, { request, response });
}

export function* listDocuments({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.holdingAccount) {
    searchParams.set("holding_account", request.holdingAccount);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_documents/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.documents.list.handleResponse, { request, response });
}

export function* listPositions({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.holdingAccount) {
    searchParams.set("holding_account", request.holdingAccount);
  }
  if (request.open) {
    searchParams.set("open", "true");
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_positions/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.positions.list.handleResponse, { request, response });
}

export function* listVersions({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.portfolio) {
    searchParams.set("portfolio", request.portfolio);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolio_versions/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.versions.list.handleResponse, { request, response });
}

export function* retrieveVersion({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolio_versions/${encodeURIComponent(request.id)}/`,
    method: "GET",
  });
  yield call(endpoints.versions.retrieve.handleResponse, { request, response });
}

export function* listWeeks({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.portfolio) {
    searchParams.set("portfolio", request.portfolio);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolio_weeks/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.weeks.list.handleResponse, { request, response });
}

export function* retrieveFundVersion({
  payload: request,
}: EndpointAction<IdRequest>) {
  const searchParams = new URLSearchParams();
  if (request.as_of) {
    searchParams.set("as_of", request.as_of);
  }
  const query = searchParams.toString();
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(request.id)}/${query ? `?${query}` : ""}`,
    method: "GET",
  });
  yield call(endpoints.fundVersions.retrieve.handleResponse, {
    request,
    response,
  });
}

export function* loadTickerCandles({
  payload: request,
}: EndpointAction<TickerCandlesRequest>) {
  const searchParams = new URLSearchParams({
    period: request.period,
    limit: String(request.limit ?? 1),
  });
  const response: APIResponse = yield call(authRequest, {
    path: `/tickers/${encodeURIComponent(request.symbol)}/candles/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.tickerCandles.handleResponse, { request, response });
}

export function* listAllocationHistory({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.fund) {
    searchParams.set("fund", request.fund);
  }
  if (request.ticker) {
    searchParams.set("ticker", request.ticker);
  }
  if (request.as_of) {
    searchParams.set("as_of", request.as_of);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_version_allocations/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.allocationHistory.list.handleResponse, {
    request,
    response,
  });
}

export function* listFundVersions({
  payload: request,
}: PaginatedEndpointAction<FilteredPageRequest>) {
  const searchParams = paginatedSearchParams(request);
  if (request.portfolioVersion) {
    searchParams.set("portfolio_version", request.portfolioVersion);
  }
  if (request.as_of) {
    searchParams.set("as_of", request.as_of);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.fundVersions.list.handleResponse, {
    request,
    response,
  });
}

export function* parsePositions({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/${encodeURIComponent(
      request.id,
    )}/parse_positions/`,
    method: "POST",
  });
  yield call(endpoints.actions.parsePositions.handleResponse, {
    request,
    response,
  });
}

export function* updateAccountTickers({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_accounts/${encodeURIComponent(request.id)}/update_tickers/`,
    method: "POST",
  });
  yield call(endpoints.actions.updateAccountTickers.handleResponse, {
    request,
    response,
  });
}

export function* updatePortfolioTickers({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/update_tickers/`,
    method: "POST",
  });
  yield call(endpoints.actions.updatePortfolioTickers.handleResponse, {
    request,
    response,
  });
}

export function* syncPerformance({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/sync_performance/`,
    method: "POST",
  });
  yield call(endpoints.actions.syncPerformance.handleResponse, {
    request,
    response,
  });
}

export function* createNewVersions({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/create_new_versions/`,
    method: "POST",
  });
  yield call(endpoints.actions.createNewVersions.handleResponse, {
    request,
    response,
  });
}

export function* commitPortfolioVersion({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolio_versions/${encodeURIComponent(request.id)}/commit/`,
    method: "POST",
  });
  yield call(endpoints.actions.commitPortfolioVersion.handleResponse, {
    request,
    response,
  });
}

export function* uploadDocument({
  payload: request,
}: EndpointAction<UploadDocumentRequest>) {
  const formData: FormData = yield call(documentForm, request);
  const response: APIResponse = yield call(authRequest, {
    path: "/holding_account_documents/",
    method: "POST",
    formData,
  });
  yield call(endpoints.actions.uploadDocument.handleResponse, {
    request,
    response,
  });
}

export function* updateDocument({
  payload: request,
}: EndpointAction<UpdateDocumentRequest>) {
  const formData: FormData = yield call(replacementForm, request);
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_documents/${encodeURIComponent(request.id)}/`,
    method: "PATCH",
    formData,
  });
  yield call(endpoints.actions.updateDocument.handleResponse, {
    request,
    response,
  });
}

export function* updateCash({
  payload: request,
}: EndpointAction<UpdateCashRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/holding_account_cash/${encodeURIComponent(request.id)}/`,
    method: "PATCH",
    body: { total: request.total },
  });
  yield call(endpoints.actions.updateCash.handleResponse, {
    request,
    response,
  });
}

export function* updateAllocation({
  payload: request,
}: EndpointAction<UpdateAllocationRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_version_allocations/${encodeURIComponent(request.id)}/`,
    method: "PATCH",
    body: {
      ...(request.weekly_confidence == null
        ? {}
        : { weekly_confidence: request.weekly_confidence }),
      ...(request.monthly_confidence == null
        ? {}
        : { monthly_confidence: request.monthly_confidence }),
      ...(request.quarterly_confidence == null
        ? {}
        : { quarterly_confidence: request.quarterly_confidence }),
      ...(request.version_action == null
        ? {}
        : { version_action: request.version_action }),
      ...(request.modify_shares == null
        ? {}
        : { modify_shares: request.modify_shares }),
    },
  });
  yield call(endpoints.actions.updateAllocation.handleResponse, {
    request,
    response,
  });
}

export function* deleteAllocation({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_version_allocations/${encodeURIComponent(request.id)}/`,
    method: "DELETE",
  });
  yield call(endpoints.actions.deleteAllocation.handleResponse, {
    request,
    response,
  });
}

export function* updateFundVersion({
  payload: request,
}: EndpointAction<UpdateFundVersionRequest>) {
  const body: Record<string, unknown> = {};
  if (request.version_action != null) {
    body.version_action = request.version_action;
  }
  if (request.modify_shares != null) {
    body.modify_shares = request.modify_shares;
  }
  if (request.portfolio_shares != null) {
    body.portfolio_shares = request.portfolio_shares;
  }
  if (request.template_shift_percentage != null) {
    body.template_shift_percentage = request.template_shift_percentage;
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(request.id)}/`,
    method: "PATCH",
    body,
  });
  yield call(endpoints.actions.updateFundVersion.handleResponse, {
    request,
    response,
  });
}

export function* listFundTemplates({
  payload: request,
}: EndpointAction<FilteredPageRequest>) {
  const searchParams = new URLSearchParams();
  if (request.page != null) {
    searchParams.set("page", String(request.page));
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_templates/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.fundTemplates.list.handleResponse, {
    request,
    response,
  });
}

export function* createFundTemplate({
  payload: request,
}: EndpointAction<CreateFundTemplateRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: "/fund_templates/",
    method: "POST",
    body: {
      name: request.name,
      derived_fund: request.derived_fund,
      source_type: request.source_type,
      ...(request.source_fund == null
        ? {}
        : { source_fund: request.source_fund }),
      ...(request.holdings_snapshot == null
        ? {}
        : { holdings_snapshot: request.holdings_snapshot }),
      ...(request.template_shift_percentage == null
        ? {}
        : { template_shift_percentage: request.template_shift_percentage }),
    },
  });
  yield call(endpoints.actions.createFundTemplate.handleResponse, {
    request,
    response,
  });
}

export function* retrieveFundHoldingsSnapshot({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_holdings_snapshots/${encodeURIComponent(request.id)}/`,
    method: "GET",
  });
  yield call(endpoints.fundHoldingsSnapshots.retrieve.handleResponse, {
    request,
    response,
  });
}

export function snapshotHoldingsForm(file: File) {
  const form = new FormData();
  form.append("file", file);
  return form;
}

export function* createFundHoldingsSnapshot({
  payload: request,
}: EndpointAction<CreateFundHoldingsSnapshotRequest>) {
  let snapshotResponse: APIResponse;
  if (request.csvFile) {
    snapshotResponse = yield call(authRequest, {
      path: "/fund_holdings_snapshots/",
      method: "POST",
      body: {
        name: request.name,
        as_of_date: request.as_of_date,
      },
    });
    if (snapshotResponse.success && snapshotResponse.data?.id) {
      const formData: FormData = yield call(
        snapshotHoldingsForm,
        request.csvFile,
      );
      const importResponse: APIResponse = yield call(authRequest, {
        path: `/fund_holdings_snapshots/${encodeURIComponent(
          snapshotResponse.data.id,
        )}/import_holdings/`,
        method: "POST",
        formData,
      });
      snapshotResponse = importResponse;
    }
  } else {
    snapshotResponse = yield call(authRequest, {
      path: "/fund_holdings_snapshots/",
      method: "POST",
      body: {
        name: request.name,
        as_of_date: request.as_of_date,
        ...(request.holdings == null ? {} : { holdings: request.holdings }),
      },
    });
  }
  yield call(endpoints.actions.createFundHoldingsSnapshot.handleResponse, {
    request,
    response: snapshotResponse,
  });

  const attach = request.attachTemplate;
  if (
    !attach ||
    !snapshotResponse.success ||
    snapshotResponse.data?.id == null
  ) {
    return;
  }

  const templateRequest: CreateFundTemplateRequest = {
    name: attach.templateName,
    derived_fund: request.derived_fund,
    source_type: "external_snapshot",
    holdings_snapshot: snapshotResponse.data.id,
    ...(attach.template_shift_percentage == null
      ? {}
      : { template_shift_percentage: attach.template_shift_percentage }),
  };
  const templateResponse: APIResponse = yield call(authRequest, {
    path: "/fund_templates/",
    method: "POST",
    body: {
      name: templateRequest.name,
      derived_fund: templateRequest.derived_fund,
      source_type: templateRequest.source_type,
      holdings_snapshot: templateRequest.holdings_snapshot,
      ...(templateRequest.template_shift_percentage == null
        ? {}
        : {
            template_shift_percentage:
              templateRequest.template_shift_percentage,
          }),
    },
  });
  yield call(endpoints.actions.createFundTemplate.handleResponse, {
    request: templateRequest,
    response: templateResponse,
  });
}

export function* syncTemplateTargets({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(
      request.id,
    )}/sync_template_targets/`,
    method: "POST",
  });
  yield call(endpoints.actions.syncTemplateTargets.handleResponse, {
    request,
    response,
  });
}

export function* advanceTemplateDca({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(
      request.id,
    )}/advance_template_dca/`,
    method: "POST",
  });
  yield call(endpoints.actions.advanceTemplateDca.handleResponse, {
    request,
    response,
  });
}

export function* applyShareAction({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(
      request.id,
    )}/apply_portfolio_share_action/`,
    method: "POST",
  });
  yield call(endpoints.actions.applyShareAction.handleResponse, {
    request,
    response,
  });
}

export function* applyVersionActions({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(
      request.id,
    )}/apply_version_actions/`,
    method: "POST",
  });
  yield call(endpoints.actions.applyVersionActions.handleResponse, {
    request,
    response,
  });
}

export function* loadDrift({ payload: request }: EndpointAction<DriftRequest>) {
  const searchParams = new URLSearchParams({
    basis: request.basis,
    as_of: request.as_of,
  });
  if (request.absolute_band_pct !== "") {
    searchParams.set("absolute_band_pct", request.absolute_band_pct);
  }
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/drift/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.drift.handleResponse, { request, response });
}

export function* loadShoppingList({
  payload: request,
}: EndpointAction<ShoppingListRequest>) {
  const searchParams = new URLSearchParams({
    threshold: request.threshold,
    as_of: request.as_of,
  });
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/shopping_list/?${searchParams.toString()}`,
    method: "GET",
  });
  yield call(endpoints.shoppingList.handleResponse, { request, response });
}

export function* updateShoppingListCheck({
  payload: request,
}: EndpointAction<ShoppingListCheckRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/portfolios/${encodeURIComponent(request.id)}/shopping_list/checks/`,
    method: "PUT",
    body: {
      portfolio_version: request.portfolio_version,
      ticker: request.ticker,
      side: request.side,
      checked: request.checked,
    },
  });
  yield call(endpoints.shoppingListCheck.handleResponse, {
    request,
    response,
  });
}

export function* allocateFromPositions({
  payload: request,
}: EndpointAction<IdRequest>) {
  const response: APIResponse = yield call(authRequest, {
    path: `/fund_versions/${encodeURIComponent(
      request.id,
    )}/allocate_from_positions/`,
    method: "POST",
  });
  yield call(endpoints.actions.allocateFromPositions.handleResponse, {
    request,
    response,
  });
}

export function* sagas() {
  yield takeEvery("week.portfolios.list/fetchPage", listPortfolios);
  yield takeEvery("week.cash.list/fetchPage", listCash);
  yield takeEvery("week.documents.list/fetchPage", listDocuments);
  yield takeEvery("week.positions.list/fetchPage", listPositions);
  yield takeEvery("week.versions.list/fetchPage", listVersions);
  yield takeEvery("week.versions.retrieve/request", retrieveVersion);
  yield takeEvery("week.weeks.list/fetchPage", listWeeks);
  yield takeEvery("week.fundVersions.list/fetchPage", listFundVersions);
  yield takeEvery("week.fundVersions.retrieve/request", retrieveFundVersion);
  yield takeEvery(
    "week.allocationHistory.list/fetchPage",
    listAllocationHistory,
  );
  yield takeEvery("week.tickerCandles/request", loadTickerCandles);
  yield takeEvery("week.interest/request", loadInterest);
  yield takeEvery("week.fundActivity/request", loadFundActivity);
  yield takeEvery("week.versionActivity/request", loadVersionActivity);
  yield takeEvery("week.recentActivity/request", loadRecentActivity);
  yield takeEvery("week.tickerActivity/request", loadTickerActivity);
  yield takeEvery("week.tickerBrokerageHeld/request", loadTickerBrokerageHeld);
  yield takeEvery("week.tickerInterest/request", loadTickerInterest);
  yield takeEvery("week.drift/request", loadDrift);
  yield takeEvery("week.shoppingList/request", loadShoppingList);
  yield takeEvery("week.shoppingListCheck/request", updateShoppingListCheck);
  yield takeEvery("week.actions.parsePositions/request", parsePositions);
  yield takeEvery(
    "week.actions.updateAccountTickers/request",
    updateAccountTickers,
  );
  yield takeEvery(
    "week.actions.updatePortfolioTickers/request",
    updatePortfolioTickers,
  );
  yield takeEvery("week.actions.syncPerformance/request", syncPerformance);
  yield takeEvery("week.actions.createNewVersions/request", createNewVersions);
  yield takeEvery(
    "week.actions.commitPortfolioVersion/request",
    commitPortfolioVersion,
  );
  yield takeEvery("week.actions.uploadDocument/request", uploadDocument);
  yield takeEvery("week.actions.updateDocument/request", updateDocument);
  yield takeEvery("week.actions.updateCash/request", updateCash);
  yield takeEvery("week.actions.updateAllocation/request", updateAllocation);
  yield takeEvery("week.actions.deleteAllocation/request", deleteAllocation);
  yield takeEvery("week.actions.updateFundVersion/request", updateFundVersion);
  yield takeEvery("week.actions.applyShareAction/request", applyShareAction);
  yield takeEvery(
    "week.actions.applyVersionActions/request",
    applyVersionActions,
  );
  yield takeEvery(
    "week.actions.allocateFromPositions/request",
    allocateFromPositions,
  );
  yield takeEvery("week.fundTemplates.list/fetchPage", listFundTemplates);
  yield takeEvery(
    "week.actions.createFundTemplate/request",
    createFundTemplate,
  );
  yield takeEvery(
    "week.actions.createFundHoldingsSnapshot/request",
    createFundHoldingsSnapshot,
  );
  yield takeEvery(
    "week.fundHoldingsSnapshots.retrieve/request",
    retrieveFundHoldingsSnapshot,
  );
  yield takeEvery(
    "week.actions.syncTemplateTargets/request",
    syncTemplateTargets,
  );
  yield takeEvery(
    "week.actions.advanceTemplateDca/request",
    advanceTemplateDca,
  );
}
