import {
  EndpointRequest,
  PaginatedEndpointRequest,
  createEndpointSlice,
  createIndirectEndpointSlice,
  createPaginatedEndpointSlice,
} from "features/api/endpoint";
import {
  Allocation,
  AllocationHistory,
  AvailableInterest,
  CashRow,
  FundActivity,
  FundHoldingsSnapshot,
  FundTemplate,
  FundVersion,
  RecentActivity,
  VersionActivity,
  TickerBrokerageHeld,
  TickerCandles,
  TickerInterest,
  Portfolio,
  PortfolioDrift,
  PortfolioVersion,
  Position,
  DriftBasis,
  QueuedJob,
  ShoppingList,
  ShoppingListCheck,
  ShoppingListSide,
  UploadedDocument,
  WeeklyResult,
} from "./types";

export type FilteredPageRequest = PaginatedEndpointRequest & {
  portfolio?: string;
  portfolioVersion?: string;
  holdingAccount?: string;
  open?: boolean;
  fund?: string;
  ticker?: string;
  /** Local calendar `YYYY-MM-DD` for trade-window fields on fund versions. */
  as_of?: string;
};

export type IdRequest = EndpointRequest & {
  id: string;
  /** Local calendar `YYYY-MM-DD` for trade-window fields on fund version retrieve. */
  as_of?: string;
};

export function idFromRequest({ id }: IdRequest) {
  return id;
}

export type FundActivityRequest = EndpointRequest & {
  portfolioId: string;
  fundId: string;
};

export function fundActivityKey({ portfolioId, fundId }: FundActivityRequest) {
  return `${portfolioId}:${fundId}`;
}

export type VersionActivityRequest = EndpointRequest & {
  versionId: string;
  fund?: string;
  ticker?: string;
};

export function versionActivityKey({
  versionId,
  fund,
  ticker,
}: VersionActivityRequest) {
  return `${versionId}:${fund ?? ""}:${ticker ?? ""}`;
}

export type RecentActivityRequest = EndpointRequest & {
  portfolioId: string;
  fund?: string;
  ticker?: string;
  as_of: string;
};

export function recentActivityKey({
  portfolioId,
  fund,
  ticker,
  as_of,
}: RecentActivityRequest) {
  return `${portfolioId}:${fund ?? ""}:${ticker ?? ""}:${as_of}`;
}

export type TickerRequest = EndpointRequest & {
  portfolioId: string;
  fundId: string;
  symbol: string;
};

export function tickerKey({ portfolioId, fundId, symbol }: TickerRequest) {
  return `${portfolioId}:${fundId}:${symbol}`;
}

export type TickerBrokerageHeldRequest = TickerRequest & {
  holdingAccountIds: string[];
};

export type CandlePeriod = "weekly" | "monthly" | "quarterly";

export type TickerCandlesRequest = EndpointRequest & {
  symbol: string;
  period: CandlePeriod;
  limit?: number;
};

export function tickerCandlesKey({
  symbol,
  period,
  limit,
}: TickerCandlesRequest) {
  return `${symbol}:${period}:${limit ?? 1}`;
}

export function allocationHistoryKey({
  page,
  fund,
  ticker,
}: FilteredPageRequest) {
  return `${page || 1}:${fund ?? ""}:${ticker ?? ""}`;
}

export type UploadDocumentRequest = EndpointRequest & {
  holdingAccountId: string;
  filename: string;
  content: string;
};

export function uploadKey({ holdingAccountId }: UploadDocumentRequest) {
  return holdingAccountId;
}

export type UpdateDocumentRequest = EndpointRequest & {
  id: string;
  filename: string;
  content: string;
};

export function documentListKey({ page, holdingAccount }: FilteredPageRequest) {
  return `${page || 1}:${holdingAccount ?? ""}`;
}

export function filteredListKey({
  page,
  portfolio,
  portfolioVersion,
}: FilteredPageRequest) {
  return `${page || 1}:${portfolio ?? ""}:${portfolioVersion ?? ""}`;
}

export type UpdateCashRequest = EndpointRequest & {
  id: string;
  total: string;
};

export type UpdateFundVersionRequest = EndpointRequest & {
  id: string;
  version_action?: string;
  modify_shares?: number;
  portfolio_shares?: number;
  template_shift_percentage?: number;
};

export type CreateFundTemplateRequest = EndpointRequest & {
  name: string;
  derived_fund: string;
  source_type: FundTemplate["source_type"];
  source_fund?: string;
  holdings_snapshot?: string;
  template_shift_percentage?: number;
};

export type SnapshotHoldingWrite = {
  symbol: string;
  weight: string;
};

export type CreateFundHoldingsSnapshotRequest = EndpointRequest & {
  /** Keys the indirect endpoint slice for in-flight attach on this fund. */
  derived_fund: string;
  name: string;
  as_of_date: string;
  holdings?: SnapshotHoldingWrite[];
  csvFile?: File;
  attachTemplate?: {
    templateName: string;
    template_shift_percentage?: number;
  };
};

export type UpdateAllocationRequest = EndpointRequest & {
  id: string;
  weekly_confidence?: number;
  monthly_confidence?: number;
  quarterly_confidence?: number;
  version_action?: string;
  modify_shares?: number;
};

export type ShoppingListRequest = EndpointRequest & {
  id: string;
  threshold: string;
  as_of: string;
};

export function shoppingListKey({ id, threshold, as_of }: ShoppingListRequest) {
  return `${id}:${threshold}:${as_of}`;
}

export type ShoppingListCheckRequest = EndpointRequest & {
  id: string;
  portfolio_version: string;
  ticker: string;
  side: ShoppingListSide;
  checked: boolean;
  sequence: number;
};

export function shoppingListCheckKey({
  id,
  ticker,
  side,
  sequence,
}: Pick<ShoppingListCheckRequest, "id" | "ticker" | "side" | "sequence">) {
  return `${id}:${ticker}:${side}:${sequence}`;
}

export type DriftRequest = EndpointRequest & {
  id: string;
  basis: DriftBasis;
  as_of: string;
  absolute_band_pct: string;
};

export function driftKey({
  id,
  basis,
  as_of,
  absolute_band_pct,
}: DriftRequest) {
  return `${id}:${basis}:${as_of}:${absolute_band_pct}`;
}

export const endpoints = {
  portfolios: {
    list: createPaginatedEndpointSlice<PaginatedEndpointRequest, Portfolio>({
      name: "week.portfolios.list",
    }),
  },
  cash: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, CashRow>({
      name: "week.cash.list",
    }),
  },
  documents: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, UploadedDocument>({
      name: "week.documents.list",
      getKeyFromRequest: documentListKey,
    }),
  },
  positions: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, Position>({
      name: "week.positions.list",
    }),
  },
  versions: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, PortfolioVersion>({
      name: "week.versions.list",
      getKeyFromRequest: filteredListKey,
    }),
    retrieve: createIndirectEndpointSlice<IdRequest, PortfolioVersion>({
      name: "week.versions.retrieve",
      getKeyFromRequest: idFromRequest,
    }),
  },
  weeks: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, WeeklyResult>({
      name: "week.weeks.list",
      getKeyFromRequest: filteredListKey,
    }),
  },
  fundVersions: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, FundVersion>({
      name: "week.fundVersions.list",
      getKeyFromRequest: filteredListKey,
    }),
    retrieve: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.fundVersions.retrieve",
      getKeyFromRequest: idFromRequest,
    }),
  },
  allocationHistory: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, AllocationHistory>({
      name: "week.allocationHistory.list",
      getKeyFromRequest: allocationHistoryKey,
    }),
  },
  tickerCandles: createIndirectEndpointSlice<
    TickerCandlesRequest,
    TickerCandles
  >({
    name: "week.tickerCandles",
    getKeyFromRequest: tickerCandlesKey,
  }),
  interest: createIndirectEndpointSlice<IdRequest, AvailableInterest>({
    name: "week.interest",
    getKeyFromRequest: idFromRequest,
  }),
  fundActivity: createIndirectEndpointSlice<FundActivityRequest, FundActivity>({
    name: "week.fundActivity",
    getKeyFromRequest: fundActivityKey,
  }),
  tickerInterest: createIndirectEndpointSlice<TickerRequest, TickerInterest>({
    name: "week.tickerInterest",
    getKeyFromRequest: tickerKey,
  }),
  tickerActivity: createIndirectEndpointSlice<TickerRequest, FundActivity>({
    name: "week.tickerActivity",
    getKeyFromRequest: tickerKey,
  }),
  tickerBrokerageHeld: createIndirectEndpointSlice<
    TickerBrokerageHeldRequest,
    TickerBrokerageHeld
  >({
    name: "week.tickerBrokerageHeld",
    getKeyFromRequest: tickerKey,
  }),
  versionActivity: createIndirectEndpointSlice<
    VersionActivityRequest,
    VersionActivity
  >({
    name: "week.versionActivity",
    getKeyFromRequest: versionActivityKey,
  }),
  recentActivity: createIndirectEndpointSlice<
    RecentActivityRequest,
    RecentActivity
  >({
    name: "week.recentActivity",
    getKeyFromRequest: recentActivityKey,
  }),
  shoppingList: createIndirectEndpointSlice<ShoppingListRequest, ShoppingList>({
    name: "week.shoppingList",
    getKeyFromRequest: shoppingListKey,
  }),
  shoppingListCheck: createIndirectEndpointSlice<
    ShoppingListCheckRequest,
    ShoppingListCheck
  >({
    name: "week.shoppingListCheck",
    getKeyFromRequest: shoppingListCheckKey,
  }),
  drift: createIndirectEndpointSlice<DriftRequest, PortfolioDrift>({
    name: "week.drift",
    getKeyFromRequest: driftKey,
  }),
  fundTemplates: {
    list: createPaginatedEndpointSlice<FilteredPageRequest, FundTemplate>({
      name: "week.fundTemplates.list",
      getKeyFromRequest: filteredListKey,
    }),
  },
  fundHoldingsSnapshots: {
    retrieve: createIndirectEndpointSlice<IdRequest, FundHoldingsSnapshot>({
      name: "week.fundHoldingsSnapshots.retrieve",
      getKeyFromRequest: idFromRequest,
    }),
  },
  actions: {
    parsePositions: createIndirectEndpointSlice<IdRequest, QueuedJob>({
      name: "week.actions.parsePositions",
      getKeyFromRequest: idFromRequest,
    }),
    updateAccountTickers: createIndirectEndpointSlice<IdRequest, QueuedJob>({
      name: "week.actions.updateAccountTickers",
      getKeyFromRequest: idFromRequest,
    }),
    updatePortfolioTickers: createIndirectEndpointSlice<IdRequest, QueuedJob>({
      name: "week.actions.updatePortfolioTickers",
      getKeyFromRequest: idFromRequest,
    }),
    syncPerformance: createIndirectEndpointSlice<IdRequest, QueuedJob>({
      name: "week.actions.syncPerformance",
      getKeyFromRequest: idFromRequest,
    }),
    createNewVersions: createIndirectEndpointSlice<IdRequest, PortfolioVersion>(
      {
        name: "week.actions.createNewVersions",
        getKeyFromRequest: idFromRequest,
      },
    ),
    commitPortfolioVersion: createIndirectEndpointSlice<
      IdRequest,
      PortfolioVersion
    >({
      name: "week.actions.commitPortfolioVersion",
      getKeyFromRequest: idFromRequest,
    }),
    uploadDocument: createIndirectEndpointSlice<
      UploadDocumentRequest,
      UploadedDocument
    >({
      name: "week.actions.uploadDocument",
      getKeyFromRequest: uploadKey,
    }),
    updateDocument: createIndirectEndpointSlice<
      UpdateDocumentRequest,
      UploadedDocument
    >({
      name: "week.actions.updateDocument",
      getKeyFromRequest: idFromRequest,
    }),
    updateCash: createIndirectEndpointSlice<UpdateCashRequest, CashRow>({
      name: "week.actions.updateCash",
      getKeyFromRequest: idFromRequest,
    }),
    updateAllocation: createIndirectEndpointSlice<
      UpdateAllocationRequest,
      Allocation
    >({
      name: "week.actions.updateAllocation",
      getKeyFromRequest: idFromRequest,
    }),
    deleteAllocation: createIndirectEndpointSlice<IdRequest>({
      name: "week.actions.deleteAllocation",
      getKeyFromRequest: idFromRequest,
    }),
    updateFundVersion: createIndirectEndpointSlice<
      UpdateFundVersionRequest,
      FundVersion
    >({
      name: "week.actions.updateFundVersion",
      getKeyFromRequest: idFromRequest,
    }),
    applyShareAction: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.actions.applyShareAction",
      getKeyFromRequest: idFromRequest,
    }),
    applyVersionActions: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.actions.applyVersionActions",
      getKeyFromRequest: idFromRequest,
    }),
    allocateFromPositions: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.actions.allocateFromPositions",
      getKeyFromRequest: idFromRequest,
    }),
    createFundTemplate: createIndirectEndpointSlice<
      CreateFundTemplateRequest,
      FundTemplate
    >({
      name: "week.actions.createFundTemplate",
      getKeyFromRequest: ({ derived_fund }) => derived_fund,
    }),
    createFundHoldingsSnapshot: createIndirectEndpointSlice<
      CreateFundHoldingsSnapshotRequest,
      FundHoldingsSnapshot
    >({
      name: "week.actions.createFundHoldingsSnapshot",
      getKeyFromRequest: ({ derived_fund }) => derived_fund,
    }),
    syncTemplateTargets: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.actions.syncTemplateTargets",
      getKeyFromRequest: idFromRequest,
    }),
    advanceTemplateDca: createIndirectEndpointSlice<IdRequest, FundVersion>({
      name: "week.actions.advanceTemplateDca",
      getKeyFromRequest: idFromRequest,
    }),
  },
};

export function documentForm({
  holdingAccountId,
  filename,
  content,
}: UploadDocumentRequest) {
  const form = new FormData();
  form.append("holding_account", holdingAccountId);
  form.append("document_type", "activity");
  form.append("document", new Blob([content], { type: "text/csv" }), filename);
  return form;
}

export function replacementForm({ filename, content }: UpdateDocumentRequest) {
  const form = new FormData();
  form.append("document", new Blob([content], { type: "text/csv" }), filename);
  return form;
}
