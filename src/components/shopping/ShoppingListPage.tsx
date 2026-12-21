import React, { useEffect, useState } from "react";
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
import { Portfolio, ShoppingList, ShoppingListItem } from "features/week/types";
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
import { ShoppingListRow } from "./ShoppingListRow";
import { ShoppingListSkeleton } from "./ShoppingListSkeleton";
import {
  CheckInFlight,
  CheckOverrides,
  DEFAULT_THRESHOLD,
  latestFailedCheck,
  overlayChecks,
  parseThreshold,
  progressLabel,
  sectionSubtotal,
  settleCheckOverrides,
  shoppingItemKey,
  skippedTickerNotice,
  splitShoppingItems,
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
  disabled: boolean,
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
      {items.map((item) => (
        <ShoppingListRow
          key={shoppingItemKey(item)}
          item={item}
          disabled={disabled}
          onToggle={(checked) => onToggle(item, checked)}
        />
      ))}
    </Box>
  );
}

export const ShoppingListPage: React.FC = () => {
  const { portfolioId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const [thresholdInput, setThresholdInput] = useState(DEFAULT_THRESHOLD);
  const [appliedThreshold, setAppliedThreshold] = useState(DEFAULT_THRESHOLD);
  const shoppingEndpoint = useSelector(
    selectors.week.shoppingList(portfolioId, appliedThreshold),
  );
  const checkEndpoints = useSelector(selectors.week.shoppingListChecks);
  const [overrides, setOverrides] = useState<CheckOverrides>({});
  const [inFlight, setInFlight] = useState<CheckInFlight>({});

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
    setInFlight(settled.inFlight);
  }

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
  }, [dispatch]);

  useEffect(() => {
    if (!portfolioId) {
      return;
    }
    dispatch(
      actions.week.shoppingList.request({
        id: portfolioId,
        threshold: appliedThreshold,
      }),
    );
  }, [appliedThreshold, dispatch, portfolioId]);

  useEffect(() => {
    setOverrides({});
    setInFlight({});
  }, [appliedThreshold, portfolioId]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const shoppingList = useHeldShoppingList(shoppingEndpoint, portfolioId);
  const failedCheck = settled.failed ?? latestFailedCheck(checkEndpoints);

  if (!shoppingList) {
    if (!shoppingEndpoint.isFilled) {
      return <ShoppingListSkeleton />;
    }
    return <Typography>Could not load the shopping list.</Typography>;
  }

  const items = overlayChecks(shoppingList.items, settled.overrides);
  const { sells, buys } = splitShoppingItems(items);
  const skipped = skippedTickerNotice(shoppingList.skipped_no_price);
  const versionId = shoppingList.portfolio_version_id;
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
    if (!versionId) {
      return;
    }
    const key = shoppingItemKey(item);
    setOverrides((current) => ({ ...current, [key]: checked }));
    setInFlight((current) => ({ ...current, [key]: checked }));
    dispatch(
      actions.week.shoppingListCheck.request({
        id: portfolioId,
        portfolio_version: versionId,
        ticker: item.ticker,
        side: item.side,
        checked,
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
              onChange={(event) => {
                const next = event.target.value;
                setThresholdInput(next);
                const parsed = parseThreshold(next);
                if (parsed != null) {
                  setAppliedThreshold(parsed);
                }
              }}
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
          {items.length === 0 ? (
            <Typography>No trades meet this threshold.</Typography>
          ) : (
            <>
              {shoppingSection(
                "Sells — do these first",
                sells,
                !versionId,
                toggleItem,
              )}
              {shoppingSection("Buys", buys, !versionId, toggleItem)}
            </>
          )}
        </>
      )}
      {failedCheck && <EndpointAlert endpoint={failedCheck} />}
    </ScopeLayout>
  );
};
