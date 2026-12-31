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

  if (
    req.method === "GET" &&
    path === "/api/v1/holding_account_positions/" &&
    url.searchParams.get("holding_account") === "acct-1" &&
    url.searchParams.get("ticker")?.toUpperCase() === "AAPL" &&
    url.searchParams.get("portfolio") === "port-1"
  ) {
    json(res, 200, {
      count: 1,
      next: null,
      previous: null,
      results: [position],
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