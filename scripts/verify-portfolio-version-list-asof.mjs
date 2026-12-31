/**
 * Browser check: VersionPage fund_versions list as_of sequences.
 * Requires mock API + Vite (see verify-trade-window-asof.mjs).
 */
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const BASE = "http://localhost:5174";
const API = "http://127.0.0.1:8005";
const OUT =
  "/cursor/stores/bc-2f9906c6-1d92-4f80-9553-377de591821c/media/portfolio-version-list-asof.json";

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

const pages = [
  {
    name: "portfolio-version-sell",
    url: `${BASE}/app/portfolios/p1/versions/v-sell`,
    expectSession: true,
  },
  {
    name: "portfolio-version-hold",
    url: `${BASE}/app/portfolios/p1/versions/v-hold`,
    expectSession: false,
  },
];

async function login(page) {
  await page.goto(`${BASE}/login`, { timeout: 60000 });
  await page.evaluate(() => {
    localStorage.setItem("auth.token", "mock-token-trade-window");
    localStorage.setItem("auth.expiry", "2099-01-01T00:00:00Z");
  });
}

function isListRequest(url) {
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(/\/fund_versions\/?([^/]*)\/?$/);
    if (!match) {
      return false;
    }
    return match[1] === "" && parsed.searchParams.has("portfolio_version");
  } catch {
    return false;
  }
}

async function main() {
  await fetch(`${API}/api/v1/portfolios/?page=1`);

  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/usr/local/bin/google-chrome",
    headless: true,
  });
  const page = await browser.newPage();
  await login(page);

  const results = [];

  for (const spec of pages) {
    const captures = [];
    const onReq = (req) => {
      const url = req.url();
      if (isListRequest(url)) {
        captures.push(new URL(url).searchParams.get("as_of"));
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

    const expected = spec.expectSession ? session : today;
    const lastTwo = captures.slice(-2);
    const stableAfterMid = afterCount === midCount;
    const finalRequestsUseExpected =
      lastTwo.length > 0 && lastTwo.every((v) => v === expected);
    const pass =
      stableAfterMid &&
      finalRequestsUseExpected &&
      captures.length > 0 &&
      captures.length <= 6 &&
      (spec.expectSession
        ? !captures.slice(2).includes(today) || captures.at(-1) === session
        : captures.every((v) => v === today));

    results.push({
      page: spec.name,
      expected_as_of: expected,
      local_today: today,
      sale_session: session,
      list_as_of_in_order: captures,
      request_count: captures.length,
      stable_after_2s: stableAfterMid,
      final_requests_use_expected: finalRequestsUseExpected,
      pass,
    });
  }

  await browser.close();

  const report = {
    git_head_expected: "3dc3789d9a1563b67911e7c8f92cfb8e466bf15b",
    checked_at: new Date().toISOString(),
    pages: results,
  };
  writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  for (const row of results) {
    console.log(JSON.stringify(row));
  }
  if (!results.every((row) => row.pass)) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
