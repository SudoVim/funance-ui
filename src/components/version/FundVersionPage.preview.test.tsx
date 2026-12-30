import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { configureStore, Middleware } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { actions, state } from "features";
import { FundVersionPage } from "./FundVersionPage";
import { PREVIEW_DEBOUNCE_MS } from "./versionActionPreview";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const portfolio = { id: "p1", name: "Main" };

const allocation = {
  id: "a1",
  version: "fv-1",
  ticker: "GLDM",
  current_price: "72",
  weekly_confidence: 10,
  monthly_confidence: 10,
  quarterly_confidence: 10,
  shares: 1000,
  version_action: "HOLD",
  modify_shares: 7,
  position_shares: 484,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  budget_delta_shares: "1.77",
  position_confidence_percentage: "0.42",
  suggested_shares: 1000,
  suggested_change: "0",
};

const silver = {
  ...allocation,
  id: "a2",
  ticker: "SLV",
  shares: 1800,
  budget: "40",
  budget_delta: "5",
  budget_delta_shares: "0.50",
};

const fundVersion = {
  id: "fv-1",
  fund: "f1",
  fund_name: "Gold",
  portfolio_version: "v-now",
  active: true,
  portfolio_shares: 505,
  version_action: "HOLD",
  modify_shares: 15,
  start_value: "70",
  end_value: null,
  position_value: "80",
  budget: "90",
  budget_delta: "10",
  confidence_percentage: "0.10",
  suggested_portfolio_change: -52,
  suggested_portfolio_change_value: "-4",
  allocations: [allocation, silver],
};

const activeVersion = {
  id: "v-now",
  portfolio: "p1",
  parent: "v-old",
  active: true,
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
  fund_versions: [
    {
      id: "fv-1",
      fund: "f1",
      fund_name: "Gold",
      portfolio_shares: 505,
      version_action: "HOLD",
      modify_shares: 15,
      position_value: "80",
      start_value: "70",
      end_value: null,
      budget: "90",
      budget_delta: "10",
      suggested_portfolio_shares: 453,
      suggested_portfolio_change: -52,
      allocations: [
        {
          ticker_symbol: "GLDM",
          start_value: "70",
          end_value: null,
          position_value: "80",
        },
        {
          ticker_symbol: "SLV",
          start_value: "30",
          end_value: null,
          position_value: "35",
        },
      ],
    },
  ],
};

const closedVersion = {
  ...activeVersion,
  id: "v-old",
  active: false,
  ended_at: "2026-12-08T06:00:00Z",
  end_value: "75",
};

const previewPayload = {
  id: "fv-1",
  budget: "120.00000000",
  budget_delta: "40.00000000",
  allocations: [
    {
      id: "a1",
      ticker: "GLDM",
      budget: "110.00000000",
      budget_delta: "30.00000000",
      budget_delta_shares: "10.00",
    },
    {
      id: "a2",
      ticker: "SLV",
      budget: "50.00000000",
      budget_delta: "15.00000000",
      budget_delta_shares: "1.50",
    },
  ],
};

function pageStore({
  version = activeVersion,
  fund = fundVersion,
}: {
  version?: typeof activeVersion;
  fund?: typeof fundVersion;
} = {}) {
  let store: ReturnType<typeof configureStore>;
  const complete: Middleware = () => (next) => (action) => {
    const result = next(action);
    if (typeof action !== "object" || action === null || !("type" in action)) {
      return result;
    }
    const payload = "payload" in action ? action.payload : undefined;
    if (action.type === "week.portfolios.list/fetchPage") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.portfolios.list.finishPage({
            request: payload,
            response: {
              status: 200,
              success: true,
              data: {
                count: 1,
                next: null,
                previous: null,
                results: [portfolio],
              },
            },
          }),
        );
      });
    }
    if (action.type === "week.versions.retrieve/request") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.versions.retrieve.finish({
            request: payload,
            response: { status: 200, success: true, data: version },
          }),
        );
      });
    }
    if (action.type === "week.fundVersions.retrieve/request") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.fundVersions.retrieve.finish({
            request: payload,
            response: { status: 200, success: true, data: fund },
          }),
        );
      });
    }
    if (action.type === "week.tickerCandles/request") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.tickerCandles.finish({
            request: payload,
            response: {
              status: 200,
              success: true,
              data: {
                symbol: payload.symbol,
                period: payload.period,
                limit: 1,
                bars: [],
                break_levels: { high: null, low: null },
                break_probabilities: {
                  upside: null,
                  downside: null,
                  inside: null,
                  sample_count: 0,
                  available: false,
                },
              },
            },
          }),
        );
      });
    }
    if (action.type === "week.interest/request") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.interest.finish({
            request: payload,
            response: {
              status: 200,
              success: true,
              data: {
                available_interest: null,
                funds: [{ id: "f1", name: "Gold", available_interest: null }],
              },
            },
          }),
        );
      });
    }
    if (action.type === "week.versionActivity/request") {
      queueMicrotask(() => {
        store.dispatch(
          actions.week.versionActivity.finish({
            request: payload,
            response: {
              status: 200,
              success: true,
              data: {
                portfolio_version_id: payload.versionId,
                active: true,
                started_at: version.started_at,
                ended_at: version.ended_at,
                window_start: "2026-12-08",
                window_end: null,
                actions: [],
                sales: [],
                generations: [],
              },
            },
          }),
        );
      });
    }
    return result;
  };
  store = configureStore({
    reducer: state,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(complete),
  });
  return store;
}

async function settle() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe("fund version action preview", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  async function renderPage({
    version = activeVersion,
    fund = fundVersion,
    path = "/app/portfolios/p1/versions/v-now/funds/fv-1",
  }: {
    version?: typeof activeVersion;
    fund?: typeof fundVersion;
    path?: string;
  } = {}) {
    const store = pageStore({ version, fund });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <Provider store={store}>
          <ThemeProvider theme={createTheme()}>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route
                  path="/app/portfolios/:portfolioId/versions/:versionId/funds/:fundVersionId"
                  element={<FundVersionPage />}
                />
              </Routes>
            </MemoryRouter>
          </ThemeProvider>
        </Provider>,
      );
    });
    await settle();
    await settle();
  }

  async function chooseAction(ticker: string, action: string) {
    const row = container?.querySelector(`[data-allocation-row]`);
    const rows = Array.from(
      container?.querySelectorAll("[data-allocation-row]") ?? [],
    );
    const target =
      rows.find((item) => item.textContent?.includes(ticker)) ?? row;
    const combo = target?.querySelector('[role="combobox"]') as HTMLElement;
    await act(async () => {
      combo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    const option = Array.from(
      document.querySelectorAll('[role="option"]'),
    ).find((item) => item.textContent === action) as HTMLElement;
    await act(async () => {
      option.click();
    });
  }

  it("shows the projected budget after a debounced action edit", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => previewPayload,
    });
    vi.stubGlobal("fetch", fetchMock);

    await renderPage();
    expect(container?.textContent).toContain("Gold");
    expect(fetchMock).not.toHaveBeenCalled();

    await chooseAction("GLDM", "BUY");
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    await settle();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      allocations: [{ id: "a1", version_action: "BUY", modify_shares: 7 }],
    });
    expect(container?.textContent).toContain("Preview\u00a0$120.00");
    expect(container?.textContent).toContain("Preview\u00a0$40.00");
    expect(container?.textContent).toContain("Preview\u00a0$110.00");
    expect(container?.textContent).toContain("Preview\u00a0+10.00");
    expect(container?.textContent).toContain("Preview\u00a0$50.00");
  });

  it("updates the preview when modify shares change", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        json: async () => previewPayload,
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          ...previewPayload,
          budget: "130.00000000",
          allocations: [
            {
              ...previewPayload.allocations[0],
              budget: "125.00000000",
              budget_delta_shares: "12.00",
            },
            previewPayload.allocations[1],
          ],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await renderPage();
    await chooseAction("GLDM", "BUY");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    await settle();

    const shares = container?.querySelector(
      'input[inputmode="numeric"]',
    ) as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set;
    await act(async () => {
      setValue?.call(shares, "12");
      shares.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    await settle();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      allocations: [{ id: "a1", version_action: "BUY", modify_shares: 12 }],
    });
    expect(container?.textContent).toContain("Preview\u00a0$130.00");
    expect(container?.textContent).toContain("Preview\u00a0+12.00");
  });

  it("does not preview a closed fund version", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await renderPage({
      version: closedVersion,
      fund: {
        ...fundVersion,
        portfolio_version: "v-old",
        active: false,
        end_value: "75",
      },
      path: "/app/portfolios/p1/versions/v-old/funds/fv-1",
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    expect(container?.querySelector('[role="combobox"]')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container?.textContent).not.toContain("Preview");
  });

  it("keeps editing available when preview fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 400,
        json: async () => ({ detail: "Cannot preview this action." }),
      }),
    );
    await renderPage();
    await chooseAction("GLDM", "BUY");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PREVIEW_DEBOUNCE_MS);
    });
    await settle();

    expect(container?.textContent).toContain(
      "Cannot preview this action. Editing and saving still work.",
    );
    const save = Array.from(container?.querySelectorAll("button") ?? []).find(
      (button) => button.textContent === "Save position",
    ) as HTMLButtonElement;
    expect(save.disabled).toEqual(false);
    expect(container?.querySelector('[role="combobox"]')).not.toBeNull();
  });
});
