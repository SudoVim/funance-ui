import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import {
  Alert,
  Box,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { Endpoint } from "features/api/endpoint";
import {
  Portfolio,
  ShoppingList,
  ShoppingListCheck,
  ShoppingListItem,
} from "features/week/types";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import {
  PortfolioName,
  ScopeCrumbs,
  ScopeLayout,
  ScopeTitle,
} from "components/dashboard/scope";
import { terms } from "components/terms";
import { EndpointAlert } from "components/utils/alerts";
import { money, pageResults } from "components/week/format";
import { portfolioVersionPath } from "components/version/paths";
import { useHeldRetrieve } from "components/version/heldRetrieve";
import { localCalendarDay } from "components/version/confidenceView";
import { versionPlanningEditable } from "components/version/versionView";
import { ShoppingListRow } from "./ShoppingListRow";
import { ShoppingListSkeleton } from "./ShoppingListSkeleton";
import {
  CheckInFlight,
  CheckOverrides,
  DEFAULT_THRESHOLD,
  THRESHOLD_DEBOUNCE_MS,
  overlayChecks,
  parseThreshold,
  progressLabel,
  sectionSubtotal,
  settleCheckOverrides,
  shoppingItemKey,
  skippedTickerNotice,
  splitShoppingItems,
  thresholdInputError,
} from "./shoppingListView";

const PAGE = { page: 1 };

function toneForDelta(value: string): "up" | "down" | "flat" {
  const amount = Number(value);
  if (amount > 0) {
    return "up";
  }
  if (amount < 0) {
    return "down";
  }
  return "flat";
}

function useHeldShoppingList(
  endpoint: {
    isFilled: boolean;
    success?: boolean;
    data?: ShoppingList;
  },
  portfolioId: string,
): ShoppingList | null {
  const live =
    endpoint.isFilled && endpoint.success && endpoint.data
      ? endpoint.data
      : null;
  const [held, setHeld] = useState<ShoppingList | null>(live);
  if (live && held !== live) {
    setHeld(live);
  }
  return live ?? (held && held.portfolio_id === portfolioId ? held : null);
}

function shoppingSection(
  title: string,
  items: ShoppingListItem[],
  tradeWindowDays: number,
  disabled: boolean,
  inFlight: CheckInFlight,
  onToggle: (item: ShoppingListItem, checked: boolean) => void,
) {
  if (items.length === 0) {
    return null;
  }
  return (
    <Box sx={{ display: "flex", flexDirection: "column" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          columnGap: 2,
          rowGap: 0.5,
          flexWrap: "wrap",
        }}
      >
        <Typography variant="h6">
          {title} · {items.length}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {money(sectionSubtotal(items))}
        </Typography>
      </Box>
      {items.map((item) => {
        const key = shoppingItemKey(item);
        return (
          <ShoppingListRow
            key={key}
            item={item}
            tradeWindowDays={tradeWindowDays}
            disabled={disabled || key in inFlight}
            onToggle={(checked) => onToggle(item, checked)}
          />
        );
      })}
    </Box>
  );
}

export const ShoppingListPage: React.FC = () => {
  const { portfolioId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const [thresholdInput, setThresholdInput] = useState(DEFAULT_THRESHOLD);
  const [appliedThreshold, setAppliedThreshold] = useState(DEFAULT_THRESHOLD);
  const [shoppingListAsOf] = useState(() => localCalendarDay());
  const shoppingEndpoint = useSelector(
    selectors.week.shoppingList(
      portfolioId,
      appliedThreshold,
      shoppingListAsOf,
    ),
  );
  const checkEndpoints = useSelector(selectors.week.shoppingListChecks);
  const [activeListVersionId, setActiveListVersionId] = useState("__none__");
  const versionEndpoint = useSelector(
    selectors.week.version(activeListVersionId),
  );
  const [overrides, setOverrides] = useState<CheckOverrides>({});
  const [inFlight, setInFlight] = useState<CheckInFlight>({});
  const [checkError, setCheckError] =
    useState<Endpoint<ShoppingListCheck> | null>(null);
  const nextSequence = useRef<Record<string, number>>({});
  const inFlightRef = useRef<CheckInFlight>({});

  const settled = settleCheckOverrides({
    overrides,
    inFlight,
    checks: checkEndpoints,
    portfolioId,
  });
  if (settled.overrides !== overrides) {
    setOverrides(settled.overrides);
  }
  if (settled.inFlight !== inFlight) {
    inFlightRef.current = settled.inFlight;
    setInFlight(settled.inFlight);
  }
  if (settled.failed && checkError !== settled.failed) {
    setCheckError(settled.failed);
  } else if (settled.succeeded && checkError) {
    setCheckError(null);
  }

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
  }, [dispatch]);

  useEffect(() => {
    const parsed = parseThreshold(thresholdInput);
    if (parsed == null || parsed === appliedThreshold) {
      return;
    }
    const timer = window.setTimeout(() => {
      setAppliedThreshold(parsed);
    }, THRESHOLD_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [appliedThreshold, thresholdInput]);

  useEffect(() => {
    if (!portfolioId) {
      return;
    }
    dispatch(
      actions.week.shoppingList.request({
        id: portfolioId,
        threshold: appliedThreshold,
        as_of: shoppingListAsOf,
      }),
    );
  }, [appliedThreshold, dispatch, portfolioId, shoppingListAsOf]);

  useEffect(() => {
    inFlightRef.current = {};
    setOverrides({});
    setInFlight({});
    setCheckError(null);
  }, [appliedThreshold, portfolioId]);

  useEffect(() => {
    return () => {
      setOverrides({});
      setInFlight({});
      setCheckError(null);
    };
  }, []);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const shoppingList = useHeldShoppingList(shoppingEndpoint, portfolioId);
  const listVersionId = shoppingList?.portfolio_version_id ?? null;

  useEffect(() => {
    if (listVersionId) {
      setActiveListVersionId(listVersionId);
    } else if (!shoppingList) {
      setActiveListVersionId("__none__");
    }
  }, [listVersionId, shoppingList]);

  useEffect(() => {
    if (!listVersionId) {
      return;
    }
    dispatch(actions.week.versions.retrieve.request({ id: listVersionId }));
  }, [dispatch, listVersionId]);

  const activeVersion = useHeldRetrieve(versionEndpoint, listVersionId ?? "");
  const checksEditable =
    listVersionId != null &&
    activeVersion != null &&
    versionPlanningEditable(activeVersion);
  const thresholdError = thresholdInputError(thresholdInput);
  const refetchError =
    shoppingList && shoppingEndpoint.isFilled && !shoppingEndpoint.success
      ? (getError(shoppingEndpoint.errorData) ??
        "Could not refresh the shopping list.")
      : null;

  if (!shoppingList) {
    if (!shoppingEndpoint.isFilled) {
      return <ShoppingListSkeleton />;
    }
    return <Typography>Could not load the shopping list.</Typography>;
  }

  const items = overlayChecks(shoppingList.items, settled.overrides);
  const { sells, buys } = splitShoppingItems(items);
  const skipped = skippedTickerNotice(shoppingList.skipped_no_price);
  const versionId = listVersionId;
  const crumbs = [
    { to: "/app", label: "Portfolios" },
    ...(versionId
      ? [
          {
            to: portfolioVersionPath(portfolioId, versionId),
            label: "Active version",
          },
        ]
      : []),
  ];

  const toggleItem = (item: ShoppingListItem, checked: boolean) => {
    if (!versionId || !checksEditable) {
      return;
    }
    const key = shoppingItemKey(item);
    if (key in inFlightRef.current) {
      return;
    }
    const sequence = (nextSequence.current[key] ?? 0) + 1;
    nextSequence.current[key] = sequence;
    inFlightRef.current = { ...inFlightRef.current, [key]: sequence };
    setOverrides((current) => ({ ...current, [key]: checked }));
    setInFlight((current) => ({ ...current, [key]: sequence }));
    dispatch(
      actions.week.shoppingListCheck.request({
        id: portfolioId,
        portfolio_version: versionId,
        ticker: item.ticker,
        side: item.side,
        checked,
        sequence,
      }),
    );
  };

  return (
    <ScopeLayout>
      <ScopeCrumbs links={crumbs} />
      <ScopeTitle>Shopping list</ScopeTitle>
      <PortfolioName>{portfolio?.name ?? "Portfolio"}</PortfolioName>
      {!versionId ? (
        <Typography>No active version.</Typography>
      ) : (
        <>
          {activeVersion && !versionPlanningEditable(activeVersion) && (
            <Typography variant="body2" color="text.secondary">
              This version is locked. Checks are read-only until you create a
              new version from the week wizard.
            </Typography>
          )}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: { xs: "stretch", sm: "center" },
              columnGap: 2,
              rowGap: 1.5,
              flexWrap: "wrap",
            }}
          >
            <Typography variant="body1">{progressLabel(items)}</Typography>
            <TextField
              label={terms.shoppingThreshold.label}
              size="small"
              value={thresholdInput}
              error={thresholdError != null}
              helperText={thresholdError ?? undefined}
              onChange={(event) => setThresholdInput(event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">$</InputAdornment>
                  ),
                },
                htmlInput: { inputMode: "decimal" },
              }}
              sx={{
                width: { xs: "100%", sm: 200 },
                "& .MuiInputBase-root": { minHeight: { xs: 44, sm: 40 } },
              }}
            />
          </Box>
          <FigureRow>
            <Figure
              {...terms.shoppingSells}
              marker="shopping-sells"
              value={money(shoppingList.totals.sell_amount)}
              tone="up"
            />
            <Figure
              {...terms.shoppingBuys}
              marker="shopping-buys"
              value={money(shoppingList.totals.buy_amount)}
              tone="down"
            />
            <Figure
              {...terms.shoppingNetCash}
              marker="shopping-net-cash"
              value={money(shoppingList.totals.net_cash_delta)}
              tone={toneForDelta(shoppingList.totals.net_cash_delta)}
            />
          </FigureRow>
          {skipped && <Alert severity="info">{skipped}</Alert>}
          {refetchError && <Alert severity="error">{refetchError}</Alert>}
          {items.length === 0 ? (
            <Typography>No trades meet this threshold.</Typography>
          ) : (
            <>
              {shoppingSection(
                "Sells — do these first",
                sells,
                shoppingList.trade_window_days,
                !checksEditable,
                inFlight,
                toggleItem,
              )}
              {shoppingSection(
                "Buys",
                buys,
                shoppingList.trade_window_days,
                !checksEditable,
                inFlight,
                toggleItem,
              )}
            </>
          )}
        </>
      )}
      {checkError && <EndpointAlert endpoint={checkError} />}
    </ScopeLayout>
  );
};
