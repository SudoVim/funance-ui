export type Term = {
  label: string;
  hint: string;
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
    hint: "Sale gains plus dividends, interest, and other income, summed across recorded weeks. Price changes on shares you still hold are not included.",
  },
  weeklyRealizedProfit: {
    label: "Weekly realized profit",
    hint: "Each bar is one week's sale gains plus dividends, interest, and other income. Price changes on shares you still hold are not included.",
  },
  bestWeek: {
    label: "Best week",
    hint: "The week with the largest realized profit.",
  },
  worstWeek: {
    label: "Worst week",
    hint: "The week with the smallest realized profit.",
  },
  weekYield: {
    label: "Bond equivalent yield",
    hint: "The semiannual bond-equivalent yield of sales that closed in the newest week. Treasury yields are quoted this way: the rate as if it compounded twice a year.",
  },
  saleYield: {
    label: "Bond equivalent yield",
    hint: "The semiannual bond-equivalent yield of every closed sale of these shares. Blank when nothing has been sold.",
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
  oneYear: {
    label: "1Y",
    hint: "Saved versions from the last year. The first point carries forward the version already in effect.",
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
    hint: "Dollars spent buying shares.",
  },
  proceeds: {
    label: "Proceeds",
    hint: "Dollars received from selling shares.",
  },
  netInvested: {
    label: "Net invested",
    hint: "Dollars spent buying shares minus the dollars recorded on sales. This is not the cost basis of shares you still hold.",
  },
  realizedGain: {
    label: "Realized gain",
    hint: "Sale price minus purchase price, for shares you have already sold.",
  },
  dividends: {
    label: "Dividends",
    hint: "Cash dividends received on these shares. Interest and capital-gain distributions are not included.",
  },
  dividendReturn: {
    label: "Dividend return",
    hint: "Dividends divided by net invested. This is every dividend received, not an annual yield. Blank when net invested is zero or negative.",
  },
  totalProfit: {
    label: "Total profit",
    hint: "Realized gain plus dividends.",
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
} as const satisfies Record<string, Term>;
