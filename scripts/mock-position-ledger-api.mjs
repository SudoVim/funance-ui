#!/usr/bin/env node
/**
 * Minimal mock funance API for browser verification of position ledger UI.
 * Serves Knox-style auth, account/position resolve filters, and ledger subroutes.
 */
import http from "node:http";
import { URL } from "node:url";

const PORT = Number(process.env.MOCK_API_PORT ?? 8005);
const HOST = process.env.MOCK_API_HOST ?? "127.0.0.1";

const position = {
  id: "pos-1",
  holding_account: "acct-1",
  ticker_symbol: "AAPL",
  ticker: "AAPL",
  quantity: "10.00000000",
  cost_basis: "100.00000000",
  current_price: "15.00000000",
  value: "150.00000000",
  total_sale_profit: "5.00000000",
  total_generation_profit: "1.25000000",
  total_profit: "6.25000000",
  created_at: "2026-01-01T00:00:00.000000Z",
  updated_at: "2026-01-02T00:00:00.000000Z",
};

const actionsPage1 = [
  {
    id: "act-1",
    purchased_on: "2026-01-01",
    action: "buy",
    quantity: "5.00000000",
    remaining_quantity: "3.00000000",
    price: "10.00000000",
    created_at: "2026-01-01T00:00:00.000000Z",
    updated_at: "2026-01-01T00:00:00.000000Z",
  },
  {
    id: "act-2",
    purchased_on: "2026-01-05",
    action: "sell",
    quantity: "2.00000000",
    remaining_quantity: null,
    price: "12.00000000",
    created_at: "2026-01-05T00:00:00.000000Z",
    updated_at: "2026-01-05T00:00:00.000000Z",
  },
];

const actionsPage2 = [
  {
    id: "act-3",
    purchased_on: "2026-01-10",
    action: "buy",
    quantity: "7.00000000",
    remaining_quantity: "7.00000000",
    price: "11.00000000",
    created_at: "2026-01-10T00:00:00.000000Z",
    updated_at: "2026-01-10T00:00:00.000000Z",
  },
];

const sales = [
  {
    id: "sale-1",
    quantity: "2.00000000",
    purchase_date: "2026-01-01",
    purchase_price: "10.00000000",
    sale_date: "2026-01-05",
    sale_price: "12.00000000",
    profit: "4.00000000",
    created_at: "2026-01-05T00:00:00.000000Z",
    updated_at: "2026-01-05T00:00:00.000000Z",
  },
];

const availableLots = [
  {
    id: "act-1",
    purchased_on: "2026-01-01",
    quantity: "5.00000000",
    remaining_quantity: "3.00000000",
    price: "10.00000000",
  },
  {
    id: "act-3",
    purchased_on: "2026-01-10",
    quantity: "7.00000000",
    remaining_quantity: "7.00000000",
    price: "11.00000000",
  },
];

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  });
  res.end(payload);
}

function unauthorized(res) {
  json(res, 401, { detail: "Invalid token." });
}

function parseAuth(req) {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Token ")) {
    return null;
  }
  return header.slice("Token ".length);
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    });
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://${HOST}:${PORT}`);
  const path = url.pathname;

  if (req.method === "POST" && path === "/api/v1/accounts/login") {
    json(res, 200, {
      token: "mock-token-verification",
      expiry: "2099-12-31T00:00:00Z",
    });
    return;
  }

  const token = parseAuth(req);
  if (!token || token !== "mock-token-verification") {
    unauthorized(res);
    return;
  }

  if (req.method === "GET" && path === "/api/v1/accounts/account") {
    json(res, 200, {
      email: "mock@example.com",
      first_name: "Mock",
      last_name: "User",
      username: "mock",
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/holding_accounts/acct-1/") {
    json(res, 200, {
      id: "acct-1",
      name: "Mock Brokerage",
      number: "",
      currency: "USD",
      portfolio: "port-1",
      available_cash: "1000.0000",
      created_at: "2026-01-01T00:00:00.000000Z",
      updated_at: "2026-01-01T00:00:00.000000Z",
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/holding_account_positions/") {
    const ticker = url.searchParams.get("ticker")?.toUpperCase();
    const portfolio = url.searchParams.get("portfolio");
    const holdingAccount = url.searchParams.get("holding_account");
    const matchesPortfolioTicker =
      ticker === "AAPL" &&
      portfolio === "port-1" &&
      (!holdingAccount || holdingAccount === "acct-1");
    if (matchesPortfolioTicker) {
      json(res, 200, {
        count: 1,
        next: null,
        previous: null,
        results: [position],
      });
      return;
    }
  }

  if (req.method === "GET" && path === "/api/v1/portfolios/") {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [{ id: "port-1", name: "Mock Portfolio", active_version: "v-mock" }],
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/portfolios/port-1/available_interest/") {
    json(res, 200, {
      available_interest: "0.05",
      funds: [
        {
          id: "fund-1",
          name: "Mock Fund",
          available_interest: "0.05",
          tickers: [
            {
              symbol: "AAPL",
              available_interest: "0.12",
            },
          ],
        },
      ],
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/portfolio_versions/v-mock/") {
    json(res, 200, {
      id: "v-mock",
      portfolio: "port-1",
      parent: null,
      active: true,
      committed_at: null,
      started_at: "2026-01-01T06:00:00Z",
      ended_at: null,
      start_cash: "100.0000",
      start_value: "1000.00000000",
      end_cash: null,
      end_value: null,
      current_cash: "100.0000",
      current_value: "1100.00000000",
      change: null,
      change_percent: null,
      fund_versions: [
        {
          id: "fv-1",
          fund: "fund-1",
          fund_name: "Mock Fund",
          portfolio_shares: 1000,
          version_action: "HOLD",
          modify_shares: 0,
          position_value: "1100.00000000",
          start_value: "1000.00000000",
          end_value: null,
          budget: "1100.00000000",
          budget_delta: "0",
          suggested_portfolio_shares: null,
          suggested_portfolio_change: null,
          allocations: [
            {
              ticker_symbol: "AAPL",
              start_value: "1000.00000000",
              end_value: null,
              position_value: "1100.00000000",
            },
          ],
        },
      ],
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/portfolio_versions/v-mock/activity/") {
    json(res, 200, {
      window_start: "2026-01-01",
      window_end: "2026-01-31",
      actions: [],
      sales: [],
      generations: [],
    });
    return;
  }

  if (req.method === "GET" && path === "/api/v1/fund_versions/fv-1/") {
    json(res, 200, {
      id: "fv-1",
      fund: "fund-1",
      fund_name: "Mock Fund",
      portfolio_version: "v-mock",
      active: true,
      portfolio_shares: 1000,
      version_action: "HOLD",
      modify_shares: 0,
      start_value: "1000.00000000",
      end_value: null,
      position_value: "1100.00000000",
      budget: "1100.00000000",
      budget_delta: "0",
      confidence_percentage: "0",
      suggested_portfolio_change: null,
      suggested_portfolio_change_value: "0",
      trade_window_as_of: "2026-01-31",
      trade_window_days: 30,
      allocations: [
        {
          id: "alloc-1",
          version: "fv-1",
          ticker: "AAPL",
          current_price: "15.00000000",
          weekly_confidence: 0,
          monthly_confidence: 0,
          quarterly_confidence: 0,
          shares: 1000,
          version_action: "HOLD",
          modify_shares: 0,
          position_shares: 10,
          position_value: "1100.00000000",
          budget: "1100.00000000",
          budget_delta: "0",
          budget_delta_shares: "0",
          suggested_shares: 1000,
          suggested_change: "0",
          start_value: "1000.00000000",
        },
      ],
    });
    return;
  }

  if (
    req.method === "GET" &&
    path === "/api/v1/portfolios/port-1/recent_activity/"
  ) {
    json(res, 200, {
      window_start: "2026-01-01",
      window_end: "2026-01-31",
      trade_window_days: 30,
      actions: [],
      sales: [],
      generations: [],
    });
    return;
  }

  const candlesMatch = path.match(
    /^\/api\/v1\/tickers\/([^/]+)\/candles\/$/,
  );
  if (req.method === "GET" && candlesMatch) {
    const symbol = decodeURIComponent(candlesMatch[1]);
    const period = url.searchParams.get("period") ?? "weekly";
    json(res, 200, {
      symbol,
      period,
      limit: 30,
      bars: [],
      break_levels: { high: null, low: null },
      break_probabilities: {
        upside: null,
        downside: null,
        inside: null,
        sample_count: 0,
        available: false,
      },
    });
    return;
  }

  if (
    req.method === "GET" &&
    path === "/api/v1/holding_account_purchases/"
  ) {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "pur-1",
          ticker: { symbol: "AAPL" },
          price: 10,
          quantity: 5,
          purchased_at: "2026-01-01T00:00:00Z",
          created_at: "2026-01-01T00:00:00Z",
        },
      ],
    });
    return;
  }

  const ledgerMatch = path.match(
    /^\/api\/v1\/holding_account_positions\/([^/]+)\/(actions|sales|generations|available_lots)\/$/,
  );
  if (req.method === "GET" && ledgerMatch) {
    const [, positionId, kind] = ledgerMatch;
    if (positionId !== "pos-1") {
      json(res, 404, { detail: "Not found." });
      return;
    }
    if (kind === "actions") {
      const page = Number(url.searchParams.get("page") ?? "1");
      if (page === 1) {
        json(res, 200, {
          count: 3,
          next: `http://${HOST}:${PORT}/api/v1/holding_account_positions/pos-1/actions/?page=2`,
          previous: null,
          results: actionsPage1,
        });
        return;
      }
      json(res, 200, {
        count: 3,
        next: null,
        previous: `http://${HOST}:${PORT}/api/v1/holding_account_positions/pos-1/actions/?page=1`,
        results: actionsPage2,
      });
      return;
    }
    if (kind === "sales") {
      json(res, 200, {
        count: sales.length,
        next: null,
        previous: null,
        results: sales,
      });
      return;
    }
    if (kind === "generations") {
      json(res, 200, {
        count: 0,
        next: null,
        previous: null,
        results: [],
      });
      return;
    }
    if (kind === "available_lots") {
      json(res, 200, {
        count: availableLots.length,
        next: null,
        previous: null,
        results: availableLots,
      });
      return;
    }
  }

  json(res, 404, { detail: `No mock for ${req.method} ${path}` });
});

server.listen(PORT, HOST, () => {
  console.log(`mock API listening on http://${HOST}:${PORT}`);
});