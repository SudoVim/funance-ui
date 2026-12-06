import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { configureStore, Middleware } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { describe, afterEach, it, expect } from "vitest";
import { actions, state } from "features";
import { AccountCard } from "./AccountCard";

const account = {
  id: "a1",
  name: "Fidelity",
  currency: "US",
  available_cash: "10",
};

const activity = {
  id: "doc-1",
  holding_account: "a1",
  document: "data/holding_account_documents/ffffeeee-history-2026.csv",
  document_type: "activity",
  created_at: "2026-01-03T00:00:00Z",
};

const page = {
  count: 1,
  next: null,
  previous: null,
  results: [activity],
};

function activityStore() {
  const fetches: unknown[] = [];
  let store: ReturnType<typeof configureStore>;
  const completeLists: Middleware = () => (next) => (action) => {
    const result = next(action);
    if (
      typeof action === "object" &&
      action !== null &&
      "type" in action &&
      action.type === "week.documents.list/fetchPage" &&
      fetches.length < 20
    ) {
      fetches.push(action);
      const request = "payload" in action ? action.payload : undefined;
      queueMicrotask(() => {
        store.dispatch(
          actions.week.documents.list.finishPage({
            request,
            response: { status: 200, success: true, data: page },
          }),
        );
      });
    }
    return result;
  };
  store = configureStore({
    reducer: state,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(completeLists),
  });
  return { store, fetches };
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
}

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("activity file refresh", () => {
  let root: Root | undefined;
  let container: HTMLDivElement | undefined;

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    container?.remove();
  });

  it("reloads the activity list once after a file is replaced", async () => {
    const { store, fetches } = activityStore();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <Provider store={store}>
          <AccountCard
            account={account}
            cashRows={[]}
            onRefresh={() => undefined}
          />
        </Provider>,
      );
    });
    await settle();
    const afterMount = fetches.length;
    expect(afterMount).toBeGreaterThan(0);

    await act(async () => {
      store.dispatch(
        actions.week.updateDocument.finish({
          request: {
            id: activity.id,
            filename: "history-2026.csv",
            content: "Run Date,Action\n",
          },
          response: { status: 200, success: true, data: activity },
        }),
      );
    });
    await settle();
    await settle();

    expect(fetches.length).toEqual(afterMount + 1);
    expect(container.textContent).toContain("history-2026.csv");
    expect(container.textContent).not.toContain("Loading activity files");
  });
});
