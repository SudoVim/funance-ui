#!/usr/bin/env node
/**
 * Mock API for week wizard version-lock browser checks.
 * LOCKED=1 starts with committed_at set on the active version.
 */
import http from "node:http";

const PORT = Number(process.env.PORT ?? 8005);
const startLocked = process.env.LOCKED === "1";

let activeVersion = {
  id: "v-active",
  portfolio: "p1",
  parent: null,
  active: true,
  committed_at: startLocked ? "2026-12-30T18:00:00Z" : null,
  started_at: "2026-01-01T06:00:00Z",
  ended_at: null,
  start_cash: "10",
  start_value: "100",
  end_cash: null,
  end_value: null,
  current_cash: "12",
  current_value: "110",
  change: null,
  change_percent: null,
  sale_revenue: "0",
  dividend_revenue: "0",
  fund_versions: [],
};

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      resolve(raw ? JSON.parse(raw) : {});
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    });
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (path === "/api/v1/accounts/login" && req.method === "POST") {
    json(res, 200, { token: "mock-week-lock", expiry: "2099-01-01T00:00:00Z" });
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

  if (
    (path === "/api/v1/portfolios/" || path === "/api/v1/portfolios") &&
    req.method === "GET"
  ) {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "p1",
          name: "Week Lock Demo",
          active_version: activeVersion.id,
          available_cash: "12",
          position_value: "98",
          total_value: "110",
          cost_basis: "90",
          holding_accounts: ["ha1"],
          funds: [],
        },
      ],
    });
    return;
  }

  if (path.startsWith("/api/v1/holding_accounts") && req.method === "GET") {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "ha1",
          name: "Brokerage",
          portfolio: "p1",
          currency: "US",
        },
      ],
    });
    return;
  }

  if (path.startsWith("/api/v1/holding_account_cash") && req.method === "GET") {
    json(res, 200, { count: 0, next: null, previous: null, results: [] });
    return;
  }

  if (
    (path === "/api/v1/portfolio_versions/" ||
      path === "/api/v1/portfolio_versions") &&
    req.method === "GET"
  ) {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [activeVersion],
    });
    return;
  }

  const versionRetrieve = path.match(
    /^\/api\/v1\/portfolio_versions\/([^/]+)\/?$/,
  );
  if (versionRetrieve && req.method === "GET") {
    const id = versionRetrieve[1];
    if (id === activeVersion.id) {
      json(res, 200, activeVersion);
      return;
    }
    json(res, 404, { detail: "Not found." });
    return;
  }

  const commitMatch = path.match(
    /^\/api\/v1\/portfolio_versions\/([^/]+)\/commit\/?$/,
  );
  if (commitMatch && req.method === "POST") {
    const id = commitMatch[1];
    if (id !== activeVersion.id) {
      json(res, 400, { detail: "Not the active version." });
      return;
    }
    if (!activeVersion.committed_at) {
      activeVersion = {
        ...activeVersion,
        committed_at: "2026-12-31T20:00:00Z",
      };
    }
    json(res, 200, activeVersion);
    return;
  }

  const createMatch = path.match(
    /^\/api\/v1\/portfolios\/([^/]+)\/create_new_versions\/?$/,
  );
  if (createMatch && req.method === "POST") {
    const previous = {
      ...activeVersion,
      active: false,
      ended_at: "2027-01-01T06:00:00Z",
      end_cash: activeVersion.current_cash,
      end_value: activeVersion.current_value,
    };
    activeVersion = {
      ...activeVersion,
      id: "v-next",
      parent: previous.id,
      active: true,
      committed_at: null,
      started_at: "2027-01-01T06:00:00Z",
      start_cash: previous.end_cash,
      start_value: previous.end_value,
    };
    json(res, 200, activeVersion);
    return;
  }

  if (path.startsWith("/api/v1/portfolio_weeks") && req.method === "GET") {
    json(res, 200, { count: 0, next: null, previous: null, results: [] });
    return;
  }

  if (path.includes("/drift") && req.method === "GET") {
    const basis = url.searchParams.get("basis") ?? "holdings_vs_planning";
    const asOf = url.searchParams.get("as_of") ?? "2026-01-01";
    const band = url.searchParams.get("absolute_band_pct");
    const empty = process.env.DRIFT_EMPTY === "1";
    json(res, 200, {
      portfolio_id: "p1",
      portfolio_version_id: activeVersion.id,
      basis,
      absolute_band_pct: band ? String(Number(band) / 100) : null,
      as_of: asOf,
      tickers: empty
        ? []
        : [
            {
              ticker: "GLDM",
              template_weight: "0.40000000",
              planning_weight: "0.50000000",
              holding_weight: "0.45000000",
              planning_vs_template: "0.10000000",
              holdings_vs_planning: "-0.05000000",
              holdings_vs_template: "0.05000000",
              planning_vs_template_breach: band ? true : null,
              holdings_vs_planning_breach: null,
              holdings_vs_template_breach: null,
            },
            {
              ticker: "MSFT",
              template_weight: null,
              planning_weight: "0.50000000",
              holding_weight: "0.55000000",
              planning_vs_template: null,
              holdings_vs_planning: "0.05000000",
              holdings_vs_template: null,
            },
          ],
    });
    return;
  }

  if (path.includes("available_interest") && req.method === "GET") {
    json(res, 200, {
      available_interest: "0.02",
      funds: [],
    });
    return;
  }

  if (path.includes("shopping_list") && req.method === "GET") {
    const asOf = url.searchParams.get("as_of") ?? "2026-01-01";
    json(res, 200, {
      portfolio_id: "p1",
      portfolio_version_id: activeVersion.id,
      threshold: url.searchParams.get("threshold") ?? "200",
      trade_window_days: 30,
      items: [
        {
          ticker: "GLDM",
          side: "SELL",
          shares: 10,
          estimated_amount: "2500.00",
          current_price: "250.00",
          held_quantity: "12.00000000",
          target_budget: "500.00",
          current_value: "3000.00",
          budget_delta: "-2500.00",
          close_out: false,
          checked: false,
          funds: [{ fund_id: "f1", fund_name: "Core", budget: "500.00" }],
          trade_window_as_of: "2026-01-05",
          last_buy_on: "2025-12-20",
          last_sell_on: "2025-12-28",
        },
        {
          ticker: "MSFT",
          side: "BUY",
          shares: 5,
          estimated_amount: "1800.00",
          current_price: "360.00",
          held_quantity: "2.00000000",
          target_budget: "2500.00",
          current_value: "720.00",
          budget_delta: "1800.00",
          close_out: false,
          checked: false,
          funds: [{ fund_id: "f1", fund_name: "Core", budget: "2500.00" }],
          trade_window_as_of: asOf,
          last_buy_on: null,
          last_sell_on: null,
        },
      ],
      skipped_no_price: [],
      totals: {
        sell_amount: "2500.00",
        buy_amount: "1800.00",
        net_cash_delta: "700.00",
      },
    });
    return;
  }

  json(res, 404, { detail: `mock: ${path}` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `Week-lock mock API on http://127.0.0.1:${PORT} (startLocked=${startLocked})`,
  );
});