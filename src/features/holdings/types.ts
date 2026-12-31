import {
  PaginatedEndpoint,
  Endpoint,
  IndirectEndpoint,
  EndpointRequest,
} from "features/api/endpoint";

export type HoldingAccount = {
  id: string;
  name: string;
  number?: string;
  currency: string;
  portfolio?: string | null;
  available_cash: number | string;
};

export type Ticker = {
  symbol: string;
};

export type HoldingAccountPurchase = {
  id: string;
  ticker: Ticker;
  price: number;
  quantity: number;
  purchased_at: string;
  created_at: string;
};

export type AccountRequest = EndpointRequest & {
  id: string;
};

export type CurrentState = {
  currentAccount?: AccountRequest;
};

export type CurrentPositionState = {
  currentPosition?: Ticker;
};

export type AccountsState = {
  list: PaginatedEndpoint<HoldingAccount>;
  get: IndirectEndpoint<HoldingAccount>;
  create: Endpoint<HoldingAccount>;
  createPurchase: IndirectEndpoint<HoldingAccountPurchase>;
  current: CurrentState;
};

export type AccountPurchasesState = {
  list: PaginatedEndpoint<HoldingAccountPurchase>;
  delete: IndirectEndpoint;
};

export type Sale = {
  ticker: Ticker;
  buy: HoldingAccountPurchase;
  sell: HoldingAccountPurchase;
};

export type AccountPosition = {
  ticker: Ticker;
  shares: number;
  costBasis: number;
  rawPurchases: HoldingAccountPurchase[];
  heldPurchases: HoldingAccountPurchase[];
  sales: Sale[];
  profit: number;
};

export type HoldingAccountPurchasesBySymbol = Record<
  string,
  HoldingAccountPurchase[]
>;

export type HoldingAccountPositionsBySymbol = Record<string, AccountPosition>;

export type AccountPositionsState = {
  current: {
    currentPosition?: Ticker;
  };
};

export type HoldingAccountPositionApi = {
  id: string;
  holding_account: string;
  ticker_symbol: string;
  ticker: string | null;
  quantity: string;
  cost_basis: string | null;
  current_price: string | null;
  value: string | null;
  total_sale_profit: string;
  total_generation_profit: string;
  total_profit: string;
  created_at: string;
  updated_at: string;
};

export type HoldingAccountPositionAction = {
  id: string;
  purchased_on: string;
  action: "buy" | "sell";
  quantity: string;
  remaining_quantity: string | null;
  price: string;
  created_at: string;
  updated_at: string;
};

export type HoldingAccountPositionSale = {
  id: string;
  quantity: string;
  purchase_date: string;
  purchase_price: string;
  sale_date: string;
  sale_price: string;
  profit: string;
  created_at: string;
  updated_at: string;
};

export type HoldingAccountPositionGeneration = {
  id: string;
  date: string;
  event: string;
  amount: string;
  cost_basis: string;
  created_at: string;
  updated_at: string;
};

export type HoldingAccountPositionAvailableLot = {
  id: string;
  purchased_on: string;
  quantity: string;
  remaining_quantity: string;
  price: string;
};

export type HoldingAccountPositionsState = {
  resolve: IndirectEndpoint<HoldingAccountPositionApi>;
  actions: PaginatedEndpoint<HoldingAccountPositionAction>;
  sales: PaginatedEndpoint<HoldingAccountPositionSale>;
  generations: PaginatedEndpoint<HoldingAccountPositionGeneration>;
  availableLots: PaginatedEndpoint<HoldingAccountPositionAvailableLot>;
};

export type State = {
  accounts: AccountsState;
  accountPurchases: AccountPurchasesState;
  positions: AccountPositionsState;
  holdingAccountPositions: HoldingAccountPositionsState;
};
