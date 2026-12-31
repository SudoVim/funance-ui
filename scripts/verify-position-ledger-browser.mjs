#!/usr/bin/env node
/**
 * Browser verification: signed-in session + mock API → position ledger page.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const UI_URL = process.env.UI_URL ?? "http://127.0.0.1:5174";
const TARGET_PATH = "/app/accounts/acct-1/positions/AAPL";
const MEDIA_DIR =
  process.env.MEDIA_DIR ??
  "/cursor/stores/bc-2f9906c6-1d92-4f80-9553-377de591821c/media";

const OUT = {
  full: path.join(MEDIA_DIR, "position-ledger-mock-full.png"),
  trades: path.join(MEDIA_DIR, "position-ledger-mock-trades.png"),
  generations: path.join(MEDIA_DIR, "position-ledger-mock-generations-empty.png"),
  video: path.join(MEDIA_DIR, "position-ledger-mock-walkthrough.webm"),
};

async function main() {
  await mkdir(MEDIA_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    recordVideo: {
      dir: MEDIA_DIR,
      size: { width: 1280, height: 900 },
    },
  });

  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console: ${msg.text()}`);
    }
  });

  await page.goto(UI_URL, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    localStorage.setItem("auth.token", "mock-token-verification");
    localStorage.setItem("auth.expiry", "2099-12-31T00:00:00Z");
  });

  await page.goto(`${UI_URL}${TARGET_PATH}`, { waitUntil: "networkidle" });

  await page.getByRole("heading", { name: "Synced ledger" }).waitFor({
    timeout: 20000,
  });

  await page.screenshot({ path: OUT.full, fullPage: true });

  const tradesSummary = page.locator(".MuiAccordionSummary-root", {
    hasText: "Trades",
  });
  await tradesSummary.click();
  await page
    .getByLabel("Trades table")
    .getByText("Buy", { exact: true })
    .first()
    .waitFor({ timeout: 15000 });
  await page.screenshot({ path: OUT.trades, fullPage: true });

  const generationsSummary = page.locator(".MuiAccordionSummary-root", {
    hasText: "Generations",
  });
  await generationsSummary.click();
  await page.getByText("No cash generations.").waitFor({ timeout: 5000 });
  await page.screenshot({ path: OUT.generations, fullPage: true });

  const lotsSummary = page.locator(".MuiAccordionSummary-root", {
    hasText: "Available lots",
  });
  await lotsSummary.click();
  await page.getByLabel("Available lots table").waitFor({ timeout: 5000 });
  await page.screenshot({
    path: path.join(MEDIA_DIR, "position-ledger-mock-lots.png"),
    fullPage: true,
  });

  const salesSummary = page.locator(".MuiAccordionSummary-root", {
    hasText: "Sales",
  });
  await salesSummary.click();
  await page.getByLabel("Sales table").getByText("$4.00").waitFor({
    timeout: 5000,
  });

  const finalText = await page.locator("body").innerText();
  const checks = {
    hasSyncedLedger: finalText.includes("Synced ledger"),
    hasGenerationProfitLabel: finalText.includes("Generation profit"),
    hasTradesBuy: finalText.includes("Buy") && finalText.includes("Sell"),
    hasPaginatedActions:
      finalText.includes("2026-01-01") && finalText.includes("2026-01-10"),
    hasSalesLot: finalText.includes("$4.00"),
    hasGenerationsEmpty: finalText.includes("No cash generations."),
    hasAvailableLots:
      finalText.includes("Available lots") &&
      finalText.includes("3.00000000"),
    hasLegacyPurchases: finalText.includes("DELETE"),
  };

  const video = page.video();
  const failed = Object.entries(checks).filter(([, ok]) => !ok);
  console.log(JSON.stringify({ checks, failed, errors, screenshots: OUT }, null, 2));
  if (video) {
    await video.saveAs(OUT.video);
  }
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