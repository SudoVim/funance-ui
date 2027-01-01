import {
  EndpointRequest,
  createPaginatedEndpointSlice,
  createIndirectEndpointSlice,
  PaginatedEndpointRequest,
  createEndpointSlice,
} from "features/api/endpoint";
import {
  HoldingAccount,
  HoldingAccountPurchase,
  AccountRequest,
  HoldingAccountPositionApi,
  HoldingAccountPositionAction,
  HoldingAccountPositionSale,
  HoldingAccountPositionGeneration,
  HoldingAccountPositionAvailableLot,
} from "./types";

export type ListHoldingAccountPositionsRequest = PaginatedEndpointRequest & {
  holdingAccountId?: string;
  portfolioId?: string;
  tickerSymbol?: string;
  open?: boolean;
};

export type ResolveHoldingAccountPositionRequest = EndpointRequest & {
  /** Omit for portfolio-wide resolve via ``portfolioId`` + ``tickerSymbol``. */
  holdingAccountId?: string;
  tickerSymbol: string;
  portfolioId?: string | null;
};

export function resolveHoldingAccountPositionKey({
  holdingAccountId,
  tickerSymbol,
  portfolioId,
}: ResolveHoldingAccountPositionRequest) {
  if (holdingAccountId) {
    return `${holdingAccountId}:${tickerSymbol}:${portfolioId ?? ""}`;
  }
  return `portfolio:${portfolioId ?? ""}:${tickerSymbol}`;
}

export function holdingAccountPositionListKey({
  page,
  holdingAccountId,
  portfolioId,
  tickerSymbol,
  open,
}: ListHoldingAccountPositionsRequest) {
  return `${page || 1}:${holdingAccountId ?? ""}:${portfolioId ?? ""}:${tickerSymbol ?? ""}:${open === true ? "open" : ""}`;
}

export type PositionLedgerPageRequest = PaginatedEndpointRequest & {
  positionId: string;
};

export function positionLedgerPageKey(request: PositionLedgerPageRequest) {
  const { positionId } = request;
  if (request.url) {
    const page = new URL(request.url).searchParams.get("page") ?? "1";
    return `${positionId}:${page}`;
  }
  return `${positionId}:${request.page || 1}`;
}

export type ListAccountsRequest = PaginatedEndpointRequest & {};

export type ListAccountPurchasesRequest = PaginatedEndpointRequest & {
  holdingAccountId?: string;
  tickerSymbol?: string;
};

export function getAccountKeyFromRequest({ id }: AccountRequest) {
  return id;
}

export type CreateAccountRequest = EndpointRequest & {
  name: string;
};

export type CreatePurchaseReference = {
  account: string;
};

export type CreatePurchaseRequest = EndpointRequest &
  CreatePurchaseReference & {
    ticker: string;
    quantity: number;
    price: number;
    purchasedAt: string;
  };

export function getCreatePurchaseKeyFromRequest({
  account,
}: CreatePurchaseReference) {
  return account;
}

export type PurchaseReference = {
  id: string;
};

export type PurchaseRequest = EndpointRequest & PurchaseReference;

export function getPurchaseKeyFromRequest({ id }: PurchaseReference) {
  return id;
}

export const endpoints = {
  accounts: {
    list: createPaginatedEndpointSlice<ListAccountsRequest, HoldingAccount>({
      name: "holdings.accounts.list",
    }),
    get: createIndirectEndpointSlice<AccountRequest, HoldingAccount>({
      name: "holdings.accounts.get",
      getKeyFromRequest: getAccountKeyFromRequest,
    }),
    create: createEndpointSlice<CreateAccountRequest, HoldingAccount>({
      name: "holdings.accounts.create",
    }),
    createPurchase: createIndirectEndpointSlice<
      CreatePurchaseRequest,
      HoldingAccountPurchase
    >({
      name: "holdings.accounts.createPurchase",
      getKeyFromRequest: getCreatePurchaseKeyFromRequest,
    }),
  },
  accountPurchases: {
    list: createPaginatedEndpointSlice<
      ListAccountPurchasesRequest,
      HoldingAccountPurchase
    >({
      name: "holdings.accountPurchases.list",
    }),
    get: createIndirectEndpointSlice<PurchaseRequest, HoldingAccountPurchase>({
      name: "holdings.accountPurchases.get",
      getKeyFromRequest: getPurchaseKeyFromRequest,
    }),
    delete: createIndirectEndpointSlice<PurchaseRequest>({
      name: "holdings.accountPurchases.delete",
      getKeyFromRequest: getPurchaseKeyFromRequest,
    }),
  },
  holdingAccountPositions: {
    list: createPaginatedEndpointSlice<
      ListHoldingAccountPositionsRequest,
      HoldingAccountPositionApi
    >({
      name: "holdings.holdingAccountPositions.list",
      getKeyFromRequest: holdingAccountPositionListKey,
    }),
    resolve: createIndirectEndpointSlice<
      ResolveHoldingAccountPositionRequest,
      HoldingAccountPositionApi
    >({
      name: "holdings.holdingAccountPositions.resolve",
      getKeyFromRequest: resolveHoldingAccountPositionKey,
    }),
    actions: createPaginatedEndpointSlice<
      PositionLedgerPageRequest,
      HoldingAccountPositionAction
    >({
      name: "holdings.holdingAccountPositions.actions",
      getKeyFromRequest: positionLedgerPageKey,
    }),
    sales: createPaginatedEndpointSlice<
      PositionLedgerPageRequest,
      HoldingAccountPositionSale
    >({
      name: "holdings.holdingAccountPositions.sales",
      getKeyFromRequest: positionLedgerPageKey,
    }),
    generations: createPaginatedEndpointSlice<
      PositionLedgerPageRequest,
      HoldingAccountPositionGeneration
    >({
      name: "holdings.holdingAccountPositions.generations",
      getKeyFromRequest: positionLedgerPageKey,
    }),
    availableLots: createPaginatedEndpointSlice<
      PositionLedgerPageRequest,
      HoldingAccountPositionAvailableLot
    >({
      name: "holdings.holdingAccountPositions.availableLots",
      getKeyFromRequest: positionLedgerPageKey,
    }),
  },
};
