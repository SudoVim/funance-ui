import { FilteredPageRequest, endpoints } from "./endpoints";
import { DriftBasis, WeekState } from "./types";

type WeekRoot = {
  week: WeekState;
};

export const selectors = {
  portfolios: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.portfolios.list.getPage(state.week.portfolios, request),
  cash: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.cash.list.getPage(state.week.cash, request),
  documents: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.documents.list.getPage(state.week.documents, request),
  positions: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.positions.list.getPage(state.week.positions, request),
  versions: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.versions.list.getPage(state.week.versions, request),
  version: (id: string) => (state: WeekRoot) =>
    endpoints.versions.retrieve.getEndpoint(state.week.version, { id }),
  weeks: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.weeks.list.getPage(state.week.weeks, request),
  fundVersions: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.fundVersions.list.getPage(state.week.fundVersions, request),
  fundVersion: (id: string) => (state: WeekRoot) =>
    endpoints.fundVersions.retrieve.getEndpoint(state.week.fundVersion, { id }),
  allocationHistory: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.allocationHistory.list.getPage(
      state.week.allocationHistory,
      request,
    ),
  tickerCandles:
    (symbol: string, period: "weekly" | "monthly" | "quarterly", limit = 1) =>
    (state: WeekRoot) =>
      endpoints.tickerCandles.getEndpoint(state.week.tickerCandles, {
        symbol,
        period,
        limit,
      }),
  interest: (id: string) => (state: WeekRoot) =>
    endpoints.interest.getEndpoint(state.week.interest, { id }),
  fundActivity: (portfolioId: string, fundId: string) => (state: WeekRoot) =>
    endpoints.fundActivity.getEndpoint(state.week.fundActivity, {
      portfolioId,
      fundId,
    }),
  tickerInterest:
    (portfolioId: string, fundId: string, symbol: string) =>
    (state: WeekRoot) =>
      endpoints.tickerInterest.getEndpoint(state.week.tickerInterest, {
        portfolioId,
        fundId,
        symbol,
      }),
  tickerActivity:
    (portfolioId: string, fundId: string, symbol: string) =>
    (state: WeekRoot) =>
      endpoints.tickerActivity.getEndpoint(state.week.tickerActivity, {
        portfolioId,
        fundId,
        symbol,
      }),
  tickerBrokerageHeld:
    (portfolioId: string, fundId: string, symbol: string) =>
    (state: WeekRoot) =>
      endpoints.tickerBrokerageHeld.getEndpoint(
        state.week.tickerBrokerageHeld,
        {
          portfolioId,
          fundId,
          symbol,
        },
      ),
  versionActivity:
    (versionId: string, fund?: string, ticker?: string) => (state: WeekRoot) =>
      endpoints.versionActivity.getEndpoint(state.week.versionActivity, {
        versionId,
        fund,
        ticker,
      }),
  recentActivity:
    (portfolioId: string, as_of: string, fund?: string, ticker?: string) =>
    (state: WeekRoot) =>
      endpoints.recentActivity.getEndpoint(state.week.recentActivity, {
        portfolioId,
        as_of,
        fund,
        ticker,
      }),
  shoppingList:
    (id: string, threshold: string, as_of: string) => (state: WeekRoot) =>
      endpoints.shoppingList.getEndpoint(state.week.shoppingList, {
        id,
        threshold,
        as_of,
      }),
  drift:
    (id: string, basis: DriftBasis, as_of: string, absolute_band_pct: string) =>
    (state: WeekRoot) =>
      endpoints.drift.getEndpoint(state.week.drift, {
        id,
        basis,
        as_of,
        absolute_band_pct,
      }),
  shoppingListChecks: (state: WeekRoot) => state.week.shoppingListCheck,
  shoppingListCheck:
    (id: string, ticker: string, side: "BUY" | "SELL", sequence: number) =>
    (state: WeekRoot) =>
      endpoints.shoppingListCheck.getEndpoint(state.week.shoppingListCheck, {
        id,
        ticker,
        side,
        sequence,
      }),
  parsePositions: (id: string) => (state: WeekRoot) =>
    endpoints.actions.parsePositions.getEndpoint(
      state.week.actions.parsePositions,
      { id },
    ),
  updateAccountTickers: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updateAccountTickers.getEndpoint(
      state.week.actions.updateAccountTickers,
      { id },
    ),
  updatePortfolioTickers: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updatePortfolioTickers.getEndpoint(
      state.week.actions.updatePortfolioTickers,
      { id },
    ),
  syncPerformance: (id: string) => (state: WeekRoot) =>
    endpoints.actions.syncPerformance.getEndpoint(
      state.week.actions.syncPerformance,
      { id },
    ),
  createNewVersions: (id: string) => (state: WeekRoot) =>
    endpoints.actions.createNewVersions.getEndpoint(
      state.week.actions.createNewVersions,
      { id },
    ),
  commitPortfolioVersion: (id: string) => (state: WeekRoot) =>
    endpoints.actions.commitPortfolioVersion.getEndpoint(
      state.week.actions.commitPortfolioVersion,
      { id },
    ),
  uploadDocument: (holdingAccountId: string) => (state: WeekRoot) =>
    endpoints.actions.uploadDocument.getEndpoint(
      state.week.actions.uploadDocument,
      { holdingAccountId },
    ),
  updateDocument: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updateDocument.getEndpoint(
      state.week.actions.updateDocument,
      { id },
    ),
  updateCash: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updateCash.getEndpoint(state.week.actions.updateCash, {
      id,
    }),
  updateAllocation: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updateAllocation.getEndpoint(
      state.week.actions.updateAllocation,
      { id },
    ),
  deleteAllocation: (id: string) => (state: WeekRoot) =>
    endpoints.actions.deleteAllocation.getEndpoint(
      state.week.actions.deleteAllocation,
      { id },
    ),
  updateFundVersion: (id: string) => (state: WeekRoot) =>
    endpoints.actions.updateFundVersion.getEndpoint(
      state.week.actions.updateFundVersion,
      { id },
    ),
  applyShareAction: (id: string) => (state: WeekRoot) =>
    endpoints.actions.applyShareAction.getEndpoint(
      state.week.actions.applyShareAction,
      { id },
    ),
  applyVersionActions: (id: string) => (state: WeekRoot) =>
    endpoints.actions.applyVersionActions.getEndpoint(
      state.week.actions.applyVersionActions,
      { id },
    ),
  allocateFromPositions: (id: string) => (state: WeekRoot) =>
    endpoints.actions.allocateFromPositions.getEndpoint(
      state.week.actions.allocateFromPositions,
      { id },
    ),
  fundTemplates: (request: FilteredPageRequest) => (state: WeekRoot) =>
    endpoints.fundTemplates.list.getPage(state.week.fundTemplates, request),
  createFundTemplate: (derivedFundId: string) => (state: WeekRoot) =>
    endpoints.actions.createFundTemplate.getEndpoint(
      state.week.actions.createFundTemplate,
      { derived_fund: derivedFundId },
    ),
  createFundHoldingsSnapshot: (derivedFundId: string) => (state: WeekRoot) =>
    endpoints.actions.createFundHoldingsSnapshot.getEndpoint(
      state.week.actions.createFundHoldingsSnapshot,
      { derived_fund: derivedFundId },
    ),
  fundHoldingsSnapshot: (id: string) => (state: WeekRoot) =>
    endpoints.fundHoldingsSnapshots.retrieve.getEndpoint(
      state.week.fundHoldingsSnapshots.retrieve,
      { id },
    ),
  syncTemplateTargets: (id: string) => (state: WeekRoot) =>
    endpoints.actions.syncTemplateTargets.getEndpoint(
      state.week.actions.syncTemplateTargets,
      { id },
    ),
  advanceTemplateDca: (id: string) => (state: WeekRoot) =>
    endpoints.actions.advanceTemplateDca.getEndpoint(
      state.week.actions.advanceTemplateDca,
      { id },
    ),
};
