import { IndirectEndpoint, PaginatedEndpoint } from "features/api/endpoint";

export type Portfolio = {
  id: string;
  name: string;
  shares: number;
  active_version: string | null;
  holding_accounts: string[];
  funds: string[];
  available_cash: string;
  position_value: string;
  cost_basis?: string;
  total_value: string;
  cash_percent: string | null;
  cash_shares: number;
};

export type CashRow = {
  id: string;
  holding_account: string;
  name: string;
  total: string;
};

export type Position = {
  id: string;
  holding_account: string;
  ticker_symbol: string;
  quantity: string | null;
  cost_basis: string | null;
  current_price: string | null;
  value: string | null;
};

export type WeeklyResult = {
  id: string;
  portfolio: string;
  date: string;
  sale_profit: string | null;
  sale_interest: string | null;
  generation_profit: string | null;
  total_profit: string | null;
  net_cost_basis: string | null;
};

export type FundTickerInterest = {
  symbol: string;
  available_interest: string | null;
};

export type FundInterest = {
  id: string;
  name: string;
  available_interest: string | null;
  tickers?: FundTickerInterest[];
};

export type AvailableInterest = {
  available_interest: string | null;
  funds: FundInterest[];
};

export type TickerInterest = {
  available_interest: string | null;
};

export type TickerBrokerageHeld = {
  quantity: string;
};

export type FundActivity = {
  purchased: string;
  sale_amount: string;
  net_cost_basis: string;
  sale_profit: string;
  sale_interest: string | null;
  dividend_revenue: string;
  dividend_cost_share: string | null;
  total_profit: string;
};

export type VersionActivityFundRef = {
  id: string;
  name: string;
};

export type VersionActivityAction = {
  ticker: string;
  date: string;
  action: "buy" | "sell";
  quantity: string;
  price: string;
  notional: string;
  funds: VersionActivityFundRef[];
};

export type VersionActivitySale = {
  ticker: string;
  sale_date: string;
  quantity: string;
  sale_price: string;
  proceeds: string;
  purchase_date: string;
  purchase_price: string;
  realized_gain: string;
  funds: VersionActivityFundRef[];
};

export type VersionActivityGeneration = {
  ticker: string;
  date: string;
  event: string;
  amount: string;
  cost_basis: string;
  funds: VersionActivityFundRef[];
};

/** GET /api/v1/portfolio_versions/{id}/activity/ */
export type VersionActivity = {
  portfolio_version_id: string;
  active: boolean;
  started_at: string;
  ended_at: string | null;
  window_start: string;
  window_end: string | null;
  actions: VersionActivityAction[];
  sales: VersionActivitySale[];
  generations: VersionActivityGeneration[];
};

/** GET /api/v1/portfolios/{id}/recent_activity/ */
export type RecentActivity = {
  portfolio_id: string;
  window_start: string;
  window_end: string;
  trade_window_days: number;
  actions: VersionActivityAction[];
  sales: VersionActivitySale[];
  generations: VersionActivityGeneration[];
};

export type VersionAllocation = {
  ticker_symbol: string;
  start_value?: string | null;
  end_value?: string | null;
  position_value: string;
  cost_basis?: string;
  /** Fund allocation units for this ticker; optional until funance #166 ships. */
  shares?: number;
  /** Brokerage share count when nested under portfolio_versions (funance #176). */
  position_shares?: number | null;
  version_action?: string | null;
  modify_shares?: number;
};

export type VersionFund = {
  id: string;
  fund: string;
  fund_name: string;
  shares?: number;
  remaining_shares?: number;
  portfolio_shares: number;
  version_action: string | null;
  modify_shares: number;
  position_value: string;
  cost_basis?: string;
  start_value?: string | null;
  end_value?: string | null;
  budget: string;
  budget_delta: string;
  suggested_portfolio_shares: number | null;
  suggested_portfolio_change: number | null;
  confidence_percentage?: string | null;
  previous_confidence_percentage?: string | null;
  suggested_portfolio_change_percent?: string | null;
  suggested_portfolio_change_value?: string | null;
  allocations?: VersionAllocation[];
};

export type PortfolioVersion = {
  id: string;
  portfolio: string;
  parent: string | null;
  active: boolean;
  /** Set when the active version is locked; planning writes are blocked. */
  committed_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  start_cash: string | null;
  start_value: string | null;
  end_cash: string | null;
  end_value: string | null;
  current_cash: string;
  current_value: string;
  change: string | null;
  change_percent: string | null;
  sale_revenue?: string | null;
  dividend_revenue?: string | null;
  start_cost_basis?: string | null;
  current_cost_basis?: string | null;
  cost_basis_change?: string | null;
  value_change_ex_basis?: string | null;
  version_summary?: string;
  fund_versions: VersionFund[];
};

export type FundHoldingsSnapshotHolding = {
  id: string;
  symbol: string;
  weight: string;
};

export type FundHoldingsSnapshot = {
  id: string;
  name: string;
  as_of_date: string;
  holdings_rows?: FundHoldingsSnapshotHolding[];
  created_at?: string;
  updated_at?: string;
};

export type FundTemplate = {
  id: string;
  name: string;
  derived_fund: string;
  source_type: "internal_fund" | "external_snapshot";
  source_fund: string | null;
  holdings_snapshot: string | null;
  weight_basis: "allocation" | "brokerage";
  renormalize_mode: "proportional_100" | "cash_sleeve";
  target_invested_percent: number;
  filter_rules: Record<string, unknown>;
  template_shift_percentage: number;
  last_targets_synced_at: string | null;
  auto_sync_targets: boolean;
  created_at?: string;
  updated_at?: string;
};

export type Allocation = {
  id: string;
  version: string;
  ticker: string;
  current_price: string | null;
  weekly_confidence: number;
  monthly_confidence: number;
  quarterly_confidence: number;
  shares: number;
  /** Template goal units when a fund template is linked; read-only from API. */
  target_shares?: number;
  version_action: string;
  modify_shares: number;
  position_shares: number;
  position_value?: string;
  position_percentage?: string | null;
  budget?: string;
  budget_delta?: string;
  budget_delta_shares: string | null;
  position_confidence_percentage?: string | null;
  /** Rolled-up % on the parent portfolio version's fund allocation; null when absent. */
  previous_position_confidence_percentage?: string | null;
  suggested_shares: number | null;
  suggested_change: string | null;
  start_value?: string | null;
  end_value?: string | null;
  /** Last buy in the trade window (`as_of`); omitted until the API ships it. */
  last_buy_on?: string | null;
  /** Last sell in the trade window (`as_of`); omitted until the API ships it. */
  last_sell_on?: string | null;
  updated_at?: string;
};

export type AllocationHistory = {
  id: string;
  version: string;
  ticker: string;
  weekly_confidence: number;
  monthly_confidence: number;
  quarterly_confidence: number;
  version_active: boolean;
  portfolio_version: string | null;
  started_at: string | null;
  ended_at: string | null;
};

export type CandlePeriod = "weekly" | "monthly" | "quarterly";

export type TickerCandles = {
  symbol: string;
  period: CandlePeriod;
  limit: number;
  bars: Array<{
    date: string;
    open: string | null;
    high: string | null;
    low: string | null;
    close: string | null;
    complete: boolean;
  }>;
  break_levels: {
    high: string | null;
    low: string | null;
  };
  break_probabilities: {
    upside: string | null;
    downside: string | null;
    inside: string | null;
    sample_count: number;
    available: boolean;
  };
};

export type FundVersion = {
  id: string;
  fund: string;
  fund_name: string;
  parent?: string | null;
  portfolio_version: string | null;
  active: boolean;
  shares?: number;
  portfolio_shares: number;
  version_action: string | null;
  modify_shares: number;
  start_value?: string | null;
  end_value?: string | null;
  position_value?: string;
  budget?: string;
  budget_delta?: string;
  confidence_percentage?: string | null;
  /** Rolled-up % on the parent portfolio version's fund row; null when absent. */
  previous_confidence_percentage?: string | null;
  remaining_shares?: number;
  suggested_portfolio_shares?: number | null;
  suggested_portfolio_change: number | null;
  suggested_portfolio_change_percent?: string | null;
  suggested_portfolio_change_value: string | null;
  allocations: Allocation[];
  /** DCA glide step size (% of gap per glide); copied from template on new versions. */
  template_shift_percentage?: number;
  /** Whether this fund has an attached FundTemplate. */
  has_template?: boolean;
  /** Window end date used for trade-window fields; optional until the API ships it. */
  trade_window_as_of?: string | null;
  /** Lookback length in calendar days; defaults to 30 when absent. */
  trade_window_days?: number | null;
  updated_at?: string;
};

export type QueuedJob = {
  detail: string;
  job_id?: string;
  tickers?: number;
};

export type ShoppingListSide = "BUY" | "SELL";

export type ShoppingListFund = {
  fund_id: string;
  fund_name: string;
  budget: string;
};

export type ShoppingListItem = {
  ticker: string;
  side: ShoppingListSide;
  shares: number;
  estimated_amount: string;
  current_price: string;
  held_quantity: string;
  target_budget: string;
  current_value: string;
  budget_delta: string;
  close_out: boolean;
  checked: boolean;
  funds: ShoppingListFund[];
  trade_window_as_of: string;
  last_buy_on?: string | null;
  last_sell_on?: string | null;
};

export type ShoppingListSkipped = {
  ticker: string;
  reason: string;
};

export type ShoppingListTotals = {
  sell_amount: string;
  buy_amount: string;
  net_cash_delta: string;
};

export type ShoppingList = {
  portfolio_id: string;
  portfolio_version_id: string | null;
  threshold: string;
  trade_window_days: number;
  items: ShoppingListItem[];
  skipped_no_price: ShoppingListSkipped[];
  totals: ShoppingListTotals;
};

export type ShoppingListCheck = {
  portfolio_version: string;
  ticker: string;
  side: ShoppingListSide;
  checked: boolean;
  checked_at?: string;
};

export type DriftBasis =
  "holdings_vs_planning" | "planning_vs_template" | "holdings_vs_template";

export type DriftTickerRow = {
  ticker: string;
  template_weight: string | null;
  planning_weight: string;
  holding_weight: string;
  planning_vs_template: string | null;
  holdings_vs_planning: string;
  holdings_vs_template: string | null;
  planning_vs_template_breach?: boolean | null;
  holdings_vs_planning_breach?: boolean | null;
  holdings_vs_template_breach?: boolean | null;
};

export type PortfolioDrift = {
  portfolio_id: string;
  portfolio_version_id: string | null;
  basis: DriftBasis;
  absolute_band_pct: string | null;
  as_of: string;
  tickers: DriftTickerRow[];
};

export type UploadedDocument = {
  id: string;
  holding_account: string;
  document: string;
  document_type: string;
  order?: number | null;
  created_at?: string;
  updated_at?: string;
};

export type WeekState = {
  portfolios: PaginatedEndpoint<Portfolio>;
  cash: PaginatedEndpoint<CashRow>;
  documents: PaginatedEndpoint<UploadedDocument>;
  positions: PaginatedEndpoint<Position>;
  versions: PaginatedEndpoint<PortfolioVersion>;
  version: IndirectEndpoint<PortfolioVersion>;
  weeks: PaginatedEndpoint<WeeklyResult>;
  fundVersions: PaginatedEndpoint<FundVersion>;
  fundVersion: IndirectEndpoint<FundVersion>;
  allocationHistory: PaginatedEndpoint<AllocationHistory>;
  tickerCandles: IndirectEndpoint<TickerCandles>;
  interest: IndirectEndpoint<AvailableInterest>;
  fundActivity: IndirectEndpoint<FundActivity>;
  tickerInterest: IndirectEndpoint<TickerInterest>;
  tickerActivity: IndirectEndpoint<FundActivity>;
  tickerBrokerageHeld: IndirectEndpoint<TickerBrokerageHeld>;
  versionActivity: IndirectEndpoint<VersionActivity>;
  recentActivity: IndirectEndpoint<RecentActivity>;
  shoppingList: IndirectEndpoint<ShoppingList>;
  shoppingListCheck: IndirectEndpoint<ShoppingListCheck>;
  drift: IndirectEndpoint<PortfolioDrift>;
  fundTemplates: PaginatedEndpoint<FundTemplate>;
  fundHoldingsSnapshots: {
    retrieve: IndirectEndpoint<FundHoldingsSnapshot>;
  };
  actions: {
    parsePositions: IndirectEndpoint<QueuedJob>;
    updateAccountTickers: IndirectEndpoint<QueuedJob>;
    updatePortfolioTickers: IndirectEndpoint<QueuedJob>;
    syncPerformance: IndirectEndpoint<QueuedJob>;
    createNewVersions: IndirectEndpoint<PortfolioVersion>;
    commitPortfolioVersion: IndirectEndpoint<PortfolioVersion>;
    uploadDocument: IndirectEndpoint<UploadedDocument>;
    updateDocument: IndirectEndpoint<UploadedDocument>;
    updateCash: IndirectEndpoint<CashRow>;
    updateAllocation: IndirectEndpoint<Allocation>;
    deleteAllocation: IndirectEndpoint;
    updateFundVersion: IndirectEndpoint<FundVersion>;
    applyShareAction: IndirectEndpoint<FundVersion>;
    applyVersionActions: IndirectEndpoint<FundVersion>;
    allocateFromPositions: IndirectEndpoint<FundVersion>;
    createFundTemplate: IndirectEndpoint<FundTemplate>;
    createFundHoldingsSnapshot: IndirectEndpoint<FundHoldingsSnapshot>;
    syncTemplateTargets: IndirectEndpoint<FundVersion>;
    advanceTemplateDca: IndirectEndpoint<FundVersion>;
  };
};
