import React, { useEffect } from "react";
import { describe, beforeEach, afterEach, it, expect, vi } from "vitest";
import { THRESHOLD_DEBOUNCE_MS } from "./shoppingListView";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { shallow } from "test/shallow";
import { ShoppingListPage } from "./ShoppingListPage";

vi.mock("react", async (importOriginal) => {
  const original = await importOriginal<typeof import("react")>();
  return {
    ...original,
    useEffect: vi.fn(),
  };
});

vi.mock("react-redux", () => {
  return {
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

vi.mock("react-router", async (importOriginal) => {
  const original = await importOriginal<typeof import("react-router")>();
  return {
    ...original,
    useParams: vi.fn(),
  };
});

function filled(results) {
  return { isFilled: true, success: true, data: { results } };
}

function retrieved(data) {
  return { isFilled: true, success: true, data };
}

function childText(value: unknown): string {
  if (value == null || typeof value === "boolean") {
    return "";
  }
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map((child) => childText(child)).join("");
  }
  return "";
}

function typographyTexts(component: ReturnType<typeof shallow>) {
  const texts: string[] = [];
  const nodes = component.find("Typography");
  for (let index = 0; index < nodes.length; index += 1) {
    texts.push(childText(nodes.at(index).props().children));
  }
  return texts;
}

const portfolio = { id: "p1", name: "Main" };

const sell = {
  ticker: "AAPL",
  side: "SELL",
  shares: 12,
  estimated_amount: "2400.00",
  current_price: "200.00",
  held_quantity: "15.50000000",
  target_budget: "700.00",
  current_value: "3100.00",
  budget_delta: "-2400.00",
  close_out: true,
  checked: false,
  funds: [{ fund_id: "f1", fund_name: "Core", budget: "700.00" }],
  trade_window_as_of: "2026-12-22",
  last_buy_on: "2026-12-01",
  last_sell_on: null,
};

const buy = {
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
  checked: true,
  funds: [
    { fund_id: "f1", fund_name: "Core", budget: "1500.00" },
    { fund_id: "f2", fund_name: "Growth", budget: "1000.00" },
  ],
  trade_window_as_of: "2026-12-20",
  last_buy_on: null,
  last_sell_on: null,
};

const activeVersion = {
  id: "v-now",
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
  fund_versions: [],
};

const shoppingList = {
  portfolio_id: "p1",
  portfolio_version_id: "v-now",
  threshold: "200.00",
  trade_window_days: 30,
  items: [buy, sell],
  skipped_no_price: [{ ticker: "XYZ", reason: "missing_price" }],
  totals: {
    sell_amount: "2400.00",
    buy_amount: "1800.00",
    net_cash_delta: "600.00",
  },
};

function mockPage({
  list = retrieved(shoppingList),
  checks = {},
  version = retrieved(activeVersion),
}: {
  list?: unknown;
  checks?: unknown;
  version?: unknown;
} = {}) {
  const values = [filled([portfolio]), list, checks, version];
  let call = 0;
  useSelector.mockImplementation(() => {
    const value = values[call % values.length];
    call += 1;
    return value;
  });
}

function runEffects() {
  const effects = useEffect.mock.calls.map(([effect]) => effect);
  effects.forEach((effect) => {
    effect();
  });
}

describe("shopping list page", () => {
  let dispatch = vi.fn();

  beforeEach(() => {
    dispatch = vi.fn();
    useEffect.mockReset();
    useDispatch.mockReset();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReset();
    useParams.mockReset();
    useParams.mockReturnValue({ portfolioId: "p1" });
    mockPage();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders sells before buys with progress, totals, and a close-out badge", () => {
    const component = shallow(<ShoppingListPage />);
    expect(component.find("ScopeTitle").at(0).props().children).toEqual(
      "Shopping list",
    );
    expect(component.find("ScopeCrumbs").at(0).props().links).toEqual([
      { to: "/app", label: "Portfolios" },
      {
        to: "/app/portfolios/p1/versions/v-now",
        label: "Active version",
      },
    ]);
    expect(typographyTexts(component)).toContain("1 of 2 done");
    expect(component.find("Figure").at(0).props().value).toEqual("$2,400.00");
    expect(component.find("Figure").at(1).props().value).toEqual("$1,800.00");
    expect(component.find("Figure").at(2).props().value).toEqual("$600.00");
    const titles = typographyTexts(component).filter(
      (text) => text.startsWith("Sells") || text.startsWith("Buys"),
    );
    expect(titles[0]).toContain("Sells");
    expect(titles[1]).toContain("Buys");
    expect(component.find("ShoppingListRow").at(0).props().item.ticker).toEqual(
      "AAPL",
    );
    expect(component.find("ShoppingListRow").at(0).props().item.side).toEqual(
      "SELL",
    );
    expect(
      component.find("ShoppingListRow").at(0).props().item.close_out,
    ).toEqual(true);
    expect(component.find("ShoppingListRow").at(1).props().item.ticker).toEqual(
      "MSFT",
    );
    expect(component.find("Alert").at(0).props().children).toEqual(
      "XYZ was skipped because it has no current price.",
    );
  });

  it("disables checks when the active version is locked", () => {
    mockPage({
      version: retrieved({
        ...activeVersion,
        committed_at: "2026-12-30T18:00:00Z",
      }),
    });
    const component = shallow(<ShoppingListPage />);
    runEffects();
    expect(component.find("ShoppingListRow").at(0).props().disabled).toEqual(
      true,
    );
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    expect(dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "week.shoppingListCheck/request" }),
    );
  });

  it("checks a row immediately and saves the check", () => {
    const component = shallow(<ShoppingListPage />);
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    expect(
      component.find("ShoppingListRow").at(0).props().item.checked,
    ).toEqual(true);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.shoppingListCheck/request",
      payload: {
        id: "p1",
        portfolio_version: "v-now",
        ticker: "AAPL",
        side: "SELL",
        checked: true,
        sequence: 1,
      },
    });
    expect(component.find("ShoppingListRow").at(0).props().disabled).toEqual(
      true,
    );
  });

  it("ignores a second toggle on the same row while the save is in flight", () => {
    const component = shallow(<ShoppingListPage />);
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    component.find("ShoppingListRow").at(0).props().onToggle(false);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(
      component.find("ShoppingListRow").at(0).props().item.checked,
    ).toEqual(true);
  });

  it("unchecks a row immediately", () => {
    const component = shallow(<ShoppingListPage />);
    component.find("ShoppingListRow").at(1).props().onToggle(false);
    expect(
      component.find("ShoppingListRow").at(1).props().item.checked,
    ).toEqual(false);
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.shoppingListCheck/request",
      payload: {
        id: "p1",
        portfolio_version: "v-now",
        ticker: "MSFT",
        side: "BUY",
        checked: false,
        sequence: 1,
      },
    });
  });

  it("rolls a failed check back and shows the error", () => {
    const component = shallow(<ShoppingListPage />);
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    mockPage({
      checks: {
        "p1:AAPL:SELL:1": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: false,
          errorData: { detail: "Could not save the check." },
        },
      },
    });
    component.update(<ShoppingListPage />);
    expect(
      component.find("ShoppingListRow").at(0).props().item.checked,
    ).toEqual(false);
    expect(component.find("EndpointAlert").length).toEqual(1);
    expect(
      component.find("EndpointAlert").at(0).props().endpoint.success,
    ).toEqual(false);
  });

  it("clears the save error after a later check succeeds", () => {
    const component = shallow(<ShoppingListPage />);
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    mockPage({
      checks: {
        "p1:AAPL:SELL:1": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: false,
          errorData: { detail: "Could not save the check." },
        },
      },
    });
    component.update(<ShoppingListPage />);
    expect(component.find("EndpointAlert").length).toEqual(1);
    component.find("ShoppingListRow").at(0).props().onToggle(true);
    mockPage({
      checks: {
        "p1:AAPL:SELL:1": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: false,
          errorData: { detail: "Could not save the check." },
        },
        "p1:AAPL:SELL:2": {
          isEmpty: false,
          isLoading: false,
          isFilled: true,
          success: true,
          data: {
            portfolio_version: "v-now",
            ticker: "AAPL",
            side: "SELL",
            checked: true,
          },
        },
      },
    });
    component.update(<ShoppingListPage />);
    expect(component.find("EndpointAlert").length).toEqual(0);
    expect(
      component.find("ShoppingListRow").at(0).props().item.checked,
    ).toEqual(true);
  });

  it("shows helper text for an invalid threshold and does not refetch", () => {
    vi.useFakeTimers();
    const component = shallow(<ShoppingListPage />);
    component
      .find("TextField")
      .props()
      .onChange({
        target: { value: "" },
      });
    expect(component.find("TextField").props().error).toEqual(true);
    expect(component.find("TextField").props().helperText).toEqual(
      "Enter a minimum dollar amount.",
    );
    runEffects();
    vi.advanceTimersByTime(THRESHOLD_DEBOUNCE_MS);
    expect(dispatch).not.toHaveBeenCalledWith({
      type: "week.shoppingList/request",
      payload: { id: "p1", threshold: "" },
    });
  });

  it("debounces a valid threshold change before refetching", () => {
    vi.useFakeTimers();
    const component = shallow(<ShoppingListPage />);
    component
      .find("TextField")
      .props()
      .onChange({
        target: { value: "500" },
      });
    expect(component.find("TextField").props().value).toEqual("500");
    runEffects();
    expect(dispatch).not.toHaveBeenCalledWith({
      type: "week.shoppingList/request",
      payload: { id: "p1", threshold: "500" },
    });
    vi.advanceTimersByTime(THRESHOLD_DEBOUNCE_MS);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.shoppingList/request",
      payload: expect.objectContaining({ id: "p1", threshold: "500" }),
    });
  });

  it("keeps the last list and shows an error when a refetch fails", () => {
    const component = shallow(<ShoppingListPage />);
    mockPage({
      list: {
        isFilled: true,
        success: false,
        errorData: { detail: "Could not refresh the shopping list." },
      },
    });
    component.update(<ShoppingListPage />);
    expect(component.find("ShoppingListRow").length).toEqual(2);
    const alerts = component.find("Alert");
    const messages: string[] = [];
    for (let index = 0; index < alerts.length; index += 1) {
      messages.push(String(alerts.at(index).props().children));
    }
    expect(messages).toContain("Could not refresh the shopping list.");
  });

  it("loads the default threshold on open", () => {
    shallow(<ShoppingListPage />);
    runEffects();
    expect(dispatch).toHaveBeenCalledWith({
      type: "week.shoppingList/request",
      payload: expect.objectContaining({ id: "p1", threshold: "200" }),
    });
  });

  it("shows an empty state when no trades meet the threshold", () => {
    mockPage({
      list: retrieved({
        ...shoppingList,
        items: [],
        skipped_no_price: [],
        totals: {
          sell_amount: "0.00",
          buy_amount: "0.00",
          net_cash_delta: "0.00",
        },
      }),
    });
    const component = shallow(<ShoppingListPage />);
    expect(typographyTexts(component)).toContain(
      "No trades meet this threshold.",
    );
    expect(component.find("ShoppingListRow").length).toEqual(0);
  });

  it("shows an empty state when there is no active version", () => {
    mockPage({
      list: retrieved({
        ...shoppingList,
        portfolio_version_id: null,
        items: [],
        skipped_no_price: [],
      }),
    });
    const component = shallow(<ShoppingListPage />);
    expect(typographyTexts(component)).toContain("No active version.");
  });

  it("shows skeleton cards while the list loads", () => {
    mockPage({ list: { isFilled: false } });
    const component = shallow(<ShoppingListPage />);
    expect(component.find("ShoppingListSkeleton").length).toEqual(1);
  });
});
