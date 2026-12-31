/**
 * Headless browser check: fund version + confidence retrieve as_of values.
 * Requires: mock API (scripts/trade-window-mock-api.mjs), Vite on 5174.
 * Usage: node scripts/verify-trade-window-asof.mjs
 */
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";

const LOG_PATH =
  "/cursor/stores/bc-2f9906c6-1d92-4f80-9553-377de591821c/media/trade-window-asof-requests.log";
const BASE = "http://localhost:5174";
const API = "http://127.0.0.1:8005";

writeFileSync(LOG_PATH, "", "utf8");

const pages = [
  {
    name: "fund-sell",
    url: `${BASE}/app/portfolios/p1/versions/v-now/funds/fv-sell`,
    fundId: "fv-sell",
    expectSession: true,
  },
  {
    name: "fund-hold",
    url: `${BASE}/app/portfolios/p1/versions/v-now/funds/fv-hold`,
    fundId: "fv-hold",
    expectSession: false,
  },
  {
    name: "confidence-sell",
    url: `${BASE}/app/portfolios/p1/versions/v-now/funds/fv-sell/tickers/GLDM`,
    fundId: "fv-sell",
    expectSession: true,
  },
  {
    name: "confidence-hold",
    url: `${BASE}/app/portfolios/p1/versions/v-now/funds/fv-hold/tickers/GLDM`,
    fundId: "fv-hold",
    expectSession: false,
  },
];

function localToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function saleSession() {
  const now = new Date();
  const weekday = now.getDay();
  let daysUntilMonday;
  if (weekday === 1) {
    daysUntilMonday = 0;
  } else if (weekday === 0) {
    daysUntilMonday = 1;
  } else {
    daysUntilMonday = 8 - weekday;
  }
  const session = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilMonday,
  );
  const y = session.getFullYear();
  const m = String(session.getMonth() + 1).padStart(2, "0");
  const d = String(session.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const today = localToday();
const session = saleSession();

async function main() {
  try {
    await fetch(`${API}/api/v1/portfolios/?page=1`);
  } catch {
    console.error("Mock API not reachable on", API);
    process.exit(1);
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/local/bin/google-chrome",
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto(`${BASE}/login`, { timeout: 60000 });
  await page.evaluate(() => {
    localStorage.setItem("auth.token", "mock-token-trade-window");
    localStorage.setItem("auth.expiry", "2099-01-01T00:00:00Z");
  });

  const networkAsOf = [];

  page.on("request", (req) => {
    const u = req.url();
    if (u.includes("/fund_versions/") && u.includes("as_of=")) {
      const asOf = new URL(u).searchParams.get("as_of");
      const fundMatch = u.match(/fund_versions\/([^/?]+)/);
      networkAsOf.push({
        fund: fundMatch?.[1] ?? "?",
        as_of: asOf,
        url: u,
      });
    }
  });

  for (const spec of pages) {
    networkAsOf.length = 0;
    writeFileSync(LOG_PATH, "", "utf8");
    const captures = [];
    const onReq = (req) => {
      const u = req.url();
      if (u.includes(`/fund_versions/${spec.fundId}`) && u.includes("as_of=")) {
        captures.push(new URL(u).searchParams.get("as_of"));
      }
    };
    page.on("request", onReq);

    await page.goto(spec.url, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForTimeout(2000);
    const midCount = captures.length;
    await page.waitForTimeout(4000);
    const afterCount = captures.length;
    page.off("request", onReq);

    const logLines = readFileSync(LOG_PATH, "utf8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => line.split("as_of=")[1]);

    const allCaptures = [...captures];
    const values = [...new Set(allCaptures)];
    const expected = spec.expectSession ? session : today;
    const lastTwo = allCaptures.slice(-2);
    const stableAfterMid = afterCount === midCount;
    const finalRequestsUseExpected =
      lastTwo.length > 0 && lastTwo.every((v) => v === expected);

    console.log(
      JSON.stringify({
        page: spec.name,
        expected_as_of: expected,
        local_today: today,
        sale_session: session,
        all_as_of_in_order: allCaptures,
        unique_as_of: values,
        request_count: allCaptures.length,
        stable_after_2s: stableAfterMid,
        final_requests_use_expected: finalRequestsUseExpected,
        pass:
          stableAfterMid &&
          finalRequestsUseExpected &&
          (spec.expectSession
            ? !allCaptures.some((v, i) => i >= 2 && v === today)
            : allCaptures.every((v) => v === today)),
      }),
    );
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
