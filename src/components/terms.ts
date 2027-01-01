export type Term = {
  label: string;
  hint?: string;
  hintLead?: string;
  hintTail?: string;
};

export const terms = {
  cash: {
    label: "Cash",
    hint: "Cash in the brokerage accounts that is not invested in a security.",
  },
  marketValue: {
    label: "Market value",
    hint: "What the shares you hold would sell for at the latest price.",
  },
  totalValue: {
    label: "Total value",
    hint: "Market value plus cash.",
  },
  costBasis: {
    label: "Cost basis",
    hint: "What you paid for the shares you still hold.",
  },
  costBasisPerShare: {
    label: "Cost basis per share",
    hint: "The average price paid for the shares you still hold.",
  },
  unrealizedGain: {
    label: "Unrealized gain",
    hint: "Market value minus cost basis. A negative number is a loss on shares you still hold.",
  },
  unrealizedReturn: {
    label: "Unrealized return",
    hint: "Unrealized gain divided by cost basis. Blank when the cost basis is zero.",
  },
  annualizedReturn: {
    label: "Annualized return",
    hint: "The gain on shares you still hold, scaled to a full year and weighted by market value. It uses today's price. It is not a dividend yield, and it is not the yield of sales that already closed.",
  },
  realizedProfit: {
    label: "Realized profit",
    hint: "Sale gains plus dividends, interest, and other income in the selected range. Price changes on shares you still hold are not included.",
  },
  weeklyRealizedProfit: {
    label: "Weekly realized profit",
    hint: "Each bar is one week in the selected range: sale gains plus dividends, interest, and other income. Price changes on shares you still hold are not included.",
  },
  bestWeek: {
    label: "Best week",
    hint: "The week in the selected range with the largest realized profit.",
  },
  worstWeek: {
    label: "Worst week",
    hint: "The week in the selected range with the smallest realized profit.",
  },
  weekYield: {
    label: "Bond equivalent yield",
    hint: "The semiannual bond-equivalent yield of sales that closed in the newest week of the selected range. Treasury yields are quoted this way: the rate as if it compounded twice a year.",
  },
  saleYield: {
    label: "Bond equivalent yield",
    hint: "The semiannual bond-equivalent yield of every closed sale of these shares, across all history. Blank when nothing has been sold.",
  },
  yieldToggle: {
    label: "Yield",
    hint: "Show the semiannual bond-equivalent yield of the sales that closed each week.",
  },
  fourWeekAverage: {
    label: "4-week average",
    hint: "The average of the four weeks ending on each bar.",
  },
  valueChange: {
    label: "Value change",
    hint: "Latest value minus the value at the start of this range. Cash you added or withdrew is included, so this is not an investment return by itself. Points are saved versions, not daily prices.",
  },
  drawdown: {
    label: "Drawdown",
    hint: "How far the latest value sits below the highest value in this range.",
  },
  oneMonth: {
    label: "1M",
    hint: "Saved versions from the last month. The first point carries forward the version already in effect.",
  },
  threeMonths: {
    label: "3M",
    hint: "Saved versions from the last three months. The first point carries forward the version already in effect.",
  },
  yearToDate: {
    label: "YTD",
    hint: "Saved versions since January 1. The first point carries forward the version already in effect.",
  },
  oneYear: {
    label: "1Y",
    hint: "Saved versions from the last year. The first point carries forward the version already in effect.",
  },
  twoYears: {
    label: "2Y",
    hint: "Saved versions from the last two years. The first point carries forward the version already in effect.",
  },
  fiveYears: {
    label: "5Y",
    hint: "Saved versions from the last five years. The first point carries forward the version already in effect.",
  },
  allHistory: {
    label: "All",
    hint: "Every saved version.",
  },
  allocation: {
    label: "Allocation",
    hint: "How the latest value is split. Each slice is that holding's share of the total.",
  },
  other: {
    label: "Other",
    hint: "Value that is not assigned to a named holding or to cash.",
  },
  purchases: {
    label: "Purchases",
    hint: "Dollars spent buying shares, across all history.",
  },
  proceeds: {
    label: "Proceeds",
    hint: "Dollars received from selling shares, across all history.",
  },
  netInvested: {
    label: "Net invested",
    hint: "Dollars spent buying shares minus the dollars recorded on sales, across all history. This is not the cost basis of shares you still hold.",
  },
  realizedGain: {
    label: "Realized gain",
    hint: "Sale price minus purchase price for shares already sold, across all history.",
  },
  dividends: {
    label: "Dividends",
    hint: "Cash dividends received on these shares, across all history. Interest and capital-gain distributions are not included.",
  },
  dividendReturn: {
    label: "Dividend return",
    hint: "Dividends divided by net invested. This is every dividend received, not an annual yield. Blank when net invested is zero or negative.",
  },
  totalProfit: {
    label: "Total profit",
    hint: "Realized gain plus dividends, across all history.",
  },
  budget: {
    label: "Budget",
    hint: "The dollar target for this fund: its portfolio shares divided by the version's shares, times the version's start value plus start cash.",
  },
  budgetGap: {
    label: "Budget gap",
    hint: "Budget minus live market value. A positive number means the fund is below its target.",
  },
  budgetDeltaShares: {
    label: "Gap shares",
    hint: "Brokerage shares to buy or sell to close this position's budget gap at the latest price. A positive number is a buy. These are not fund allocation units.",
  },
  fundShares: {
    label: "Fund shares",
    hint: "Allocation units this position holds in the fund. These are not brokerage share counts.",
  },
  planningFundShares: {
    label: "Planning shares",
    hint: "Fund allocation units in the working plan. Template sync does not change these until you glide toward template.",
  },
  templateTargetShares: {
    label: "Template target",
    hint: "Fund allocation units the attached template assigns to this ticker. Updated by Sync targets, not by position apply.",
  },
  brokerageShares: {
    label: "Brokerage shares",
    hint: "Live held share count in linked brokerage accounts for this ticker.",
  },
  templateShiftPercentage: {
    label: "Template glide step",
    hint: "Percent of the gap between planning shares and template target moved on each Glide toward template run. Glide preserves total fund shares (zero-sum).",
  },
  syncTemplateTargets: {
    label: "Sync targets",
    hint: "Refresh template target shares from the model. Planning shares stay unchanged. Works while the portfolio version is locked.",
  },
  glideTowardTemplate: {
    label: "Glide toward template",
    hint: "Move planning shares one fractional step toward each template target. Does not snap to targets in one step.",
  },
  weightDrift: {
    label: "Weight drift",
    hint: "Portfolio-wide mix of template targets, planning budgets, and live holdings for tickers on the active version. Holdings use today's prices. The as-of date is echoed for trade-window context but does not reprice holdings.",
  },
  templateWeight: {
    label: "Template",
    hint: "Target mix from linked fund templates (target shares over fund shares). Blank when any allocating fund lacks a template.",
  },
  planningWeight: {
    label: "Planning",
    hint: "Mix from active allocation budgets on the active portfolio version.",
  },
  holdingWeight: {
    label: "Holdings",
    hint: "Live market value mix at portfolio scope, the same rollup as the shopping list.",
  },
  planningVsTemplate: {
    label: "Plan − template",
    hint: "Planning weight minus template weight. Blank when template weight is unavailable.",
  },
  holdingsVsPlanning: {
    label: "Hold − plan",
    hint: "Holding weight minus planning weight.",
  },
  holdingsVsTemplate: {
    label: "Hold − template",
    hint: "Holding weight minus template weight. Blank when template weight is unavailable.",
  },
  positionConfidence: {
    label: "Confidence",
    hint: "Rolled-up weekly, monthly, and quarterly confidence for this ticker. This page shows it and does not edit it.",
  },
  confidence: {
    label: "Confidence",
    hint: "Rolled-up weekly, monthly, and quarterly confidence for this fund. This page shows it and does not edit it.",
  },
  portfolioShares: {
    label: "Portfolio shares",
    hint: "Allocation units this fund holds in the portfolio. These are not brokerage share counts.",
  },
  suggestedPortfolioShares: {
    label: "Suggested portfolio shares",
    hint: "Portfolio allocation units confidence would assign this fund if you applied suggestions. The detail is the share change and approximate budget change from the current portfolio shares.",
  },
  suggestedFundShares: {
    label: "Suggested fund shares",
    hint: "Fund allocation units confidence would assign this position if you applied suggestions. The detail is the approximate budget change from the current fund shares.",
  },
  versionAction: {
    label: "Version action",
    hint: "The planned portfolio-share action for this fund: FLOAT, HOLD, ADD, HOLD_AND_ADD, REMOVE, or HOLD_AND_REMOVE.",
  },
  modifyShares: {
    label: "Modify shares",
    hint: "Portfolio shares to add or remove when the version action is applied.",
  },
  positionAction: {
    label: "Position action",
    hint: "The planned trade for this ticker: FLOAT, HOLD, SELL_REALLOCATE_SHARES, SELL_REMOVE_SHARES, or BUY. These names are not the fund actions HOLD_AND_ADD and HOLD_AND_REMOVE.",
  },
  tradeWindowBadge: {
    label: "Recent trade",
    hintLead:
      "Recent realized activity in linked brokerage accounts for this ticker:",
    hintTail:
      "Closed fund versions still use live brokerage trade dates, not trades limited to that version period. Wash-sale awareness: trading again within this window can affect tax treatment. This is informational only and does not block saves.",
  },
  positionModifyShares: {
    label: "Modify shares",
    hint: "Brokerage shares to buy or sell when the position action is applied. These are not portfolio allocation units.",
  },
  heldShares: {
    label: "Held",
    hint: "Brokerage shares currently held for this ticker.",
  },
  weeklyConfidence: {
    label: "Week",
    hint: "Weekly confidence for this ticker, from 0 to 100. This page shows it and does not edit it.",
  },
  monthlyConfidence: {
    label: "Month",
    hint: "Monthly confidence for this ticker, from 0 to 100. This page shows it and does not edit it.",
  },
  quarterlyConfidence: {
    label: "Quarter",
    hint: "Quarterly confidence for this ticker, from 0 to 100. This page shows it and does not edit it.",
  },
  allocationConfidence: {
    label: "Confidence",
    hint: "Weekly, monthly, and quarterly confidence for this ticker, from 0 to 100. They are a position-size opinion.",
  },
  confidenceDeltaVsPrevious: {
    label: "Change vs prior version",
    hint: "How this cadence's confidence integer changed compared to the prior portfolio version that held this ticker. An em dash means there is no earlier version, the current row is not in the loaded history pages yet, or the true predecessor sits on a history page this view did not load (for example a closed version on a middle page when the chain has more than two pages).",
  },
  confidenceRolledUpDeltaVsPrevious: {
    label: "Change vs prior version",
    hint: "Change in rolled-up confidence, in percentage points, compared to the parent portfolio version (the prior rebalance), not the prior calendar week. An em dash means there is no parent version or this fund or ticker was not on it.",
  },
  breakUp: {
    label: "Break up",
    hint: "How often a later finished bar closed above the last finished range.",
  },
  breakDown: {
    label: "Break down",
    hint: "How often a later finished bar closed below the last finished range.",
  },
  breakInside: {
    label: "Inside",
    hint: "How often a later finished bar closed inside the last finished range.",
  },
  confidenceTrend: {
    label: "Confidence trend",
    hint: "Weekly, monthly, and quarterly confidence stored on each past version of this ticker. A flat stretch can mean the value was copied forward.",
  },
  rangeReading: {
    label: "Range",
    hint: "The last finished range for this cadence: the chance of closing above it, the top of the range, the chance of closing below it, the bottom of the range, and the chance of closing inside it.",
  },
  applyFundShares: {
    label: "Apply fund shares",
    hint: "Rewrite this fund's portfolio shares from the saved fund action. This does not apply position actions and does not place a brokerage order.",
  },
  applyPositionActions: {
    label: "Apply position actions",
    hint: "Rewrite allocation shares from the saved position actions. BUY and SELL_REMOVE_SHARES also change portfolio shares. This does not place a brokerage order.",
  },
  resetPositionsToValue: {
    label: "Reset positions to value",
    hint: "Rewrite each position's fund shares from current market values. This does not place a brokerage order.",
  },
  remainingShares: {
    label: "Remaining shares",
    hint: "Fund allocation units that are not assigned to a position. Removing a position returns that row's fund shares here. These are not brokerage share counts.",
  },
  totalFundShares: {
    label: "Total fund shares",
    hint: "The cap on fund allocation units for this fund version. Allocated units are assigned to positions; remaining units are not. These are not portfolio shares or brokerage share counts.",
  },
  removePosition: {
    label: "Remove position",
    hint: "Drop this ticker from the active fund version. The brokerage holding stays in the account.",
  },
  versionSummary: {
    label: "Version summary",
    hint: "The stored prose for a closed version. It stays empty while the version is active.",
  },
  saleRevenue: {
    label: "Sale revenue",
    hint: "Dollars received from sales during this version. This is sale proceeds, not sale profit. Sale revenue covers every position in the portfolio's holding accounts.",
  },
  dividendRevenue: {
    label: "Dividend revenue",
    hint: "Cash dividends received during this version. Interest and capital-gain distributions are not included. Dividend revenue covers every position in the portfolio's holding accounts.",
  },
  costBasisChange: {
    label: "Cost basis change",
    hint: "Cost basis at the end of this version minus cost basis at the start. Buys raise it. Sales lower it. Cost basis covers only the tickers allocated to this version.",
  },
  valueChangeExBasis: {
    label: "Value change",
    hint: "Market-value change minus cost-basis change. This is the change in unrealized gain, separate from capital added or removed.",
  },
  shoppingSells: {
    label: "Total sells",
    hint: "Estimated dollars from the sell rows on this shopping list.",
  },
  shoppingBuys: {
    label: "Total buys",
    hint: "Estimated dollars for the buy rows on this shopping list.",
  },
  shoppingNetCash: {
    label: "Net cash delta",
    hint: "Sell dollars minus buy dollars. A positive number means the sells raise more cash than the buys spend.",
  },
  shoppingThreshold: {
    label: "Minimum threshold",
    hint: "Hide trades whose budget gap is below this dollar amount. The gap is the absolute budget delta. Close-out sells of an active allocation at a zero budget still appear.",
  },
  shares: {
    label: "Shares",
    hint: "How many shares you hold.",
  },
  symbol: {
    label: "Symbol",
    hint: "The ticker symbol.",
  },
  tradeDate: {
    label: "Date",
    hint: "The date of the trade.",
  },
  tradeType: {
    label: "Type",
    hint: "Whether the trade was a buy or a sell.",
  },
  quantity: {
    label: "Quantity",
    hint: "Shares traded. A sell is negative.",
  },
  price: {
    label: "Price",
    hint: "Price per share for this trade.",
  },
  amount: {
    label: "Amount",
    hint: "Quantity times price.",
  },
  positionSyncedLedger: {
    label: "Synced ledger",
    hint: "Parsed brokerage rows for this holding-account position (split-adjusted units). Manual purchase rows above are a separate legacy list. Trade sells and FIFO sale lots are complementary views—do not add them together.",
  },
  positionLedgerDrawer: {
    label: "Ledger",
    hint: "Open synced trades, FIFO sales, cash events, and open buy lots for this ticker in the portfolio's brokerage account—without leaving fund-version planning.",
  },
  availableLots: {
    label: "Available lots",
    hint: "Open buy lots with remaining quantity still available for FIFO sales.",
  },
  remainingQuantity: {
    label: "Remaining",
    hint: "Shares still open on this buy lot after prior FIFO sales.",
  },
  versionActivity: {
    label: "Brokerage activity",
    hint: "Synced trades, FIFO sale lots, and cash generations in this portfolio version's calendar window. Sale and dividend revenue figures above are portfolio totals; these rows are the line items. A sell on the trade blotter and its FIFO lots are two views of the same disposal—do not add them together.",
  },
  versionActivityWindow: {
    label: "Activity window",
    hint: "Inclusive calendar dates used to filter brokerage rows for this version. The active version caps at today when it has not ended.",
  },
  versionTrades: {
    label: "Trades",
    hint: "Buy and sell actions synced from holding accounts, including dividend reinvest buys.",
  },
  versionSalesLots: {
    label: "Sales",
    hint: "FIFO lots closed in this window with purchase cost and realized gain. Complements the sell rows in Trades; do not sum proceeds with trade notionals.",
  },
  versionGenerations: {
    label: "Generations",
    hint: "Cash events such as dividends, capital gains, interest, and fees synced for tickers allocated on this version.",
  },
  recentBrokerageActivity: {
    label: "Brokerage activity",
    hint: "Synced trades, FIFO sale lots, and cash generations in the last 30 calendar days through the analysis date. A sell on the trade blotter and its FIFO lots are two views of the same disposal—do not add them together.",
  },
  recentActivity: {
    label: "Recent activity",
    hint: "Brokerage trades, FIFO sale lots, and generations for this ticker in the last 30 days through the analysis date.",
  },
  recentActivityWindow: {
    label: "Last 30 days",
    hint: "Inclusive calendar dates in the backward trade window through the analysis date.",
  },
  holdingFiguresBand: {
    label: "Holding",
    hint: "Live market value, cost basis, and return figures for shares still held.",
  },
  lifetimeFiguresBand: {
    label: "Lifetime",
    hint: "Purchases, proceeds, dividends, and realized totals from brokerage history for this scope.",
  },
  generationEvent: {
    label: "Event",
    hint: "The generation type from the synced ledger.",
  },
  generationCostBasis: {
    label: "Cost basis",
    hint: "Cost basis attributed to this generation row in the synced ledger.",
  },
  generationProfit: {
    label: "Generation profit",
    hint: "Total cash from dividends, cap gains, fees, and other synced generations on this position, before portfolio allocation.",
  },
  activityFunds: {
    label: "Funds",
    hint: "Funds on this portfolio version that allocated this ticker.",
  },
  purchaseDate: {
    label: "Purchased",
    hint: "FIFO lot purchase date for this sale.",
  },
  purchasePrice: {
    label: "Purchase price",
    hint: "FIFO lot purchase price per share.",
  },
  saleDate: {
    label: "Sold",
    hint: "Date this lot closed.",
  },
  versionRealizedGain: {
    label: "Realized gain",
    hint: "Proceeds minus FIFO purchase cost for this lot in the version window.",
  },
} as const satisfies Record<string, Term>;
