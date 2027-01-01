#!/usr/bin/env node
/**
 * Browser verification: mock API + Vite → fund-version Ledger drawer + accounts ledger.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const UI_URL = process.env.UI_URL ?? "http://127.0.0.1:5174";
const FUND_VERSION_PATH =
  "/app/portfolios/port-1/versions/v-mock/funds/fv-1";
const ACCOUNTS_POSITION_PATH = "/app/accounts/acct-1/positions/AAPL";
const MEDIA_DIR =
  process.env.MEDIA_DIR ??
  "/cursor/stores/bc-2f9906c6-1d92-4f80-9553-377de591821c/media";

const OUT = {
  fundDrawerOpen: path.join(
    MEDIA_DIR,
    "fund-version-ledger-drawer-open.png",
  ),
  fundDrawerLots: path.join(MEDIA_DIR, "fund-version-ledger-drawer-lots.png"),
  fundPlanningAfterClose: path.join(
    MEDIA_DIR,
    "fund-version-after-drawer-close.png",
  ),
  accountsLedger: path.join(MEDIA_DIR, "accounts-position-ledger-after-drawer.png"),
};

async function signIn(page) {
  await page.goto(UI_URL, { waitUntil: "load" });
  await page.evaluate(() => {
    localStorage.setItem("auth.token", "mock-token-verification");
    localStorage.setItem("auth.expiry", "2099-12-31T00:00:00Z");
  });
}

async function expandLedgerSection(page, label) {
  const summary = page.locator(".MuiAccordionSummary-root", { hasText: label });
  await summary.first().click();
}

async function main() {
  await mkdir(MEDIA_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console: ${msg.text()}`);
    }
  });

  await signIn(page);
  await page.goto(`${UI_URL}${FUND_VERSION_PATH}`, { waitUntil: "load" });

  await page.getByRole("heading", { name: "Positions" }).waitFor({
    timeout: 20000,
  });
  await page.locator("button", { hasText: "Ledger" }).first().click();

  const drawer = page.locator(".MuiDrawer-root");
  await drawer.waitFor({ state: "visible", timeout: 15000 });
  await drawer.getByRole("heading", { name: "AAPL", level: 2 }).waitFor({
    timeout: 10000,
  });
  await drawer.getByRole("heading", { name: "Synced ledger" }).waitFor({
    timeout: 20000,
  });
  await drawer.locator('[aria-label="Loading synced ledger rows"]').waitFor({
    state: "hidden",
    timeout: 20000,
  });
  await page.screenshot({ path: OUT.fundDrawerOpen });

  await drawer
    .locator(".MuiAccordionSummary-root", { hasText: "Trades" })
    .click();
  await page.waitForFunction(
    () => {
      const drawerEl = document.querySelector(".MuiDrawer-root");
      return Boolean(drawerEl?.textContent?.includes("Buy"));
    },
    { timeout: 30000 },
  );

  await drawer
    .locator(".MuiAccordionSummary-root", { hasText: "Available lots" })
    .click();
  await drawer.getByLabel("Available lots table").waitFor({
    state: "visible",
    timeout: 10000,
  });
  await drawer
    .getByLabel("Available lots table")
    .getByText("3.00000000")
    .waitFor({ timeout: 10000 });
  await page.screenshot({ path: OUT.fundDrawerLots });

  const drawerText = await drawer.innerText();
  const fundDrawerHadTrades = drawerText.includes("Buy");
  const fundDrawerHadLots =
    drawerText.includes("Available lots") &&
    drawerText.includes("3.00000000");

  await drawer.getByRole("button", { name: "Close", exact: true }).click();
  await drawer.waitFor({ state: "hidden", timeout: 10000 });
  await page.getByRole("heading", { name: "Positions" }).waitFor({
    timeout: 5000,
  });
  await page.screenshot({ path: OUT.fundPlanningAfterClose });
  const planningText = await page.locator("body").innerText();
  const fundPlanningAfterClose =
    planningText.includes("Positions") &&
    !(await drawer.isVisible().catch(() => false));

  await page.goto(`${UI_URL}${ACCOUNTS_POSITION_PATH}`, {
    waitUntil: "load",
  });
  await page.getByRole("heading", { name: "Synced ledger" }).waitFor({
    timeout: 20000,
  });
  await expandLedgerSection(page, "Available lots");
  await page.getByLabel("Available lots table").waitFor({ timeout: 10000 });
  await page.screenshot({ path: OUT.accountsLedger });

  const accountsText = await page.locator("body").innerText();
  const checks = {
    fundDrawerHadLots,
    fundDrawerHadTrades,
    fundPlanningAfterClose,
    accountsStillHasSyncedLedger: accountsText.includes("Synced ledger"),
    accountsStillHasLots: accountsText.includes("3.00000000"),
  };

  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(
    JSON.stringify(
      {
        checks,
        failed,
        errors,
        clicks: [
          `Fund version ${FUND_VERSION_PATH} → button Ledger`,
          "Drawer → accordion Available lots",
          "Drawer → accordion Trades",
          "Drawer → button Close",
          `Accounts ${ACCOUNTS_POSITION_PATH} → accordion Available lots`,
        ],
        screenshots: OUT,
      },
      null,
      2,
    ),
  );

  await context.close();
  await browser.close();

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});