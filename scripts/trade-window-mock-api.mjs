/**
 * Minimal mock Funance API for trade-window browser verification.
 * Logs fund_versions retrieve as_of query params to a file.
 */
import http from "node:http";
import { appendFileSync, writeFileSync } from "node:fs";

const PORT = 8005;
const LOG_PATH =
  process.env.TRADE_WINDOW_MOCK_LOG ??
  "/cursor/stores/bc-2f9906c6-1d92-4f80-9553-377de591821c/media/trade-window-asof-requests.log";

writeFileSync(LOG_PATH, "", "utf8");

const allocationBase = {
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  suggested_shares: 1000,
  suggested_change: "0",
};

function shiftCalendarDay(day, delta) {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + delta);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function filterTradeDates(asOf, days, rawBuy, rawSell) {
  const start = shiftCalendarDay(asOf, -days);
  const inWindow = (day) => day != null && day >= start && day <= asOf;
  return {
    last_buy_on: inWindow(rawBuy) ? rawBuy : null,
    last_sell_on: inWindow(rawSell) ? rawSell : null,
  };
}

function fundVersion(id, fundName, versionAction) {
  return {
    id,
    fund: id === "fv-sell" ? "f-sell" : "f-hold",
    fund_name: fundName,
    portfolio_version: "v-now",
    active: true,
    portfolio_shares: 505,
    version_action: "HOLD",
    modify_shares: 0,
    position_value: "80",
    budget: "90",
    budget_delta: "0",
    confidence_percentage: "0.10",
    shares: 1000,
    remaining_shares: 0,
    suggested_portfolio_change: 0,
    suggested_portfolio_change_value: "0",
    allocations: [
      {
        id: "a1",
        version: id,
        ticker: "GLDM",
        version_action: versionAction,
        ...allocationBase,
        last_buy_on: "2026-12-20",
        last_sell_on: null,
      },
    ],
  };
}

function withTradeWindow(fund, asOf) {
  const days = 30;
  const alloc = fund.allocations[0];
  const rawBuy = "2026-12-20";
  const rawSell = null;
  const filtered = filterTradeDates(asOf, days, rawBuy, rawSell);
  return {
    ...fund,
    trade_window_as_of: asOf,
    trade_window_days: days,
    allocations: [{ ...alloc, ...filtered }],
  };
}

const portfolioVersionBase = {
  portfolio: "p1",
  parent: null,
  active: true,
  committed_at: null,
  started_at: "2026-12-08T06:00:00Z",
  ended_at: null,
  start_cash: "10",
  start_value: "70",
  end_cash: null,
  end_value: null,
  current_cash: "12",
  current_value: "80",
  change: null,
  change_percent: null,
  sale_revenue: "0",
  dividend_revenue: "0",
  cost_basis_change: "0",
  value_change_ex_basis: "0",
  fund_versions: [],
};

function portfolioVersionById(id) {
  return { ...portfolioVersionBase, id };
}

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  });
  res.end(payload);
}

function logAsOf(path, asOf) {
  const line = `${new Date().toISOString()}\t${path}\tas_of=${asOf ?? "(none)"}\n`;
  appendFileSync(LOG_PATH, line, "utf8");
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    });
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (path === "/api/v1/accounts/login" && req.method === "POST") {
    json(res, 200, {
      token: "mock-token-trade-window",
      expiry: "2099-01-01T00:00:00Z",
    });
    return;
  }

  if (path === "/api/v1/accounts/account" && req.method === "GET") {
    json(res, 200, {
      username: "demo",
      email: "demo@example.com",
      first_name: "Demo",
      last_name: "User",
    });
    return;
  }

  if (path.startsWith("/api/v1/portfolios") && req.method === "GET") {
    if (path.includes("available_interest")) {
      json(res, 200, {
        available_interest: "0.05",
        funds: [],
      });
      return;
    }
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [{ id: "p1", name: "Mock Portfolio" }],
    });
    return;
  }

  if (path.startsWith("/api/v1/portfolio_versions") && req.method === "GET") {
    if (
      path === "/api/v1/portfolio_versions/" ||
      path === "/api/v1/portfolio_versions"
    ) {
      json(res, 200, {
        count: 2,
        next: null,
        previous: null,
        results: [
          portfolioVersionById("v-sell"),
          portfolioVersionById("v-hold"),
        ],
      });
      return;
    }
    const id = path
      .replace(/^\/api\/v1\/portfolio_versions\//, "")
      .replace(/\/$/, "");
    if (id === "v-sell" || id === "v-hold" || id === "v-now") {
      json(res, 200, portfolioVersionById(id === "v-now" ? "v-sell" : id));
      return;
    }
    json(res, 404, { detail: `mock: unknown portfolio version ${id}` });
    return;
  }

  if (
    path.startsWith("/api/v1/fund_version_allocations") &&
    req.method === "GET"
  ) {
    json(res, 200, { count: 0, next: null, previous: null, results: [] });
    return;
  }

  if (path.startsWith("/api/v1/fund_versions") && req.method === "GET") {
    const asOf = url.searchParams.get("as_of");
    const isList =
      path === "/api/v1/fund_versions/" || path === "/api/v1/fund_versions";

    if (isList) {
      const portfolioVersion = url.searchParams.get("portfolio_version");
      logAsOf(`LIST portfolio_version=${portfolioVersion}`, asOf);
      const sellBase = fundVersion(
        "fv-sell",
        "Gold Sell",
        "SELL_REMOVE_SHARES",
      );
      const holdBase = fundVersion("fv-hold", "Gold Hold", "HOLD");
      const anchor = asOf ?? "2026-12-30";
      const results =
        portfolioVersion === "v-hold"
          ? [withTradeWindow(holdBase, anchor)]
          : [withTradeWindow(sellBase, anchor)];
      json(res, 200, {
        count: results.length,
        next: null,
        previous: null,
        results,
      });
      return;
    }

    logAsOf(path, asOf);
    if (path.includes("fv-sell")) {
      const base = fundVersion("fv-sell", "Gold Sell", "SELL_REMOVE_SHARES");
      json(res, 200, withTradeWindow(base, asOf ?? "2026-12-30"));
      return;
    }
    if (path.includes("fv-hold")) {
      const base = fundVersion("fv-hold", "Gold Hold", "HOLD");
      json(res, 200, withTradeWindow(base, asOf ?? "2026-12-30"));
      return;
    }
  }

  if (
    (path.includes("/activity") ||
      path.startsWith("/api/v1/version_activity")) &&
    req.method === "GET"
  ) {
    json(res, 200, { actions: [], sales: [], generations: [] });
    return;
  }

  if (path.startsWith("/api/v1/ticker_candles") && req.method === "GET") {
    json(res, 200, {
      symbol: "GLDM",
      period: "weekly",
      limit: 26,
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

  json(res, 404, { detail: `mock: not found ${path}` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Trade-window mock API on http://127.0.0.1:${PORT}`);
  console.log(`Logging as_of to ${LOG_PATH}`);
});
