import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { EndpointAlert } from "components/utils/alerts";
import { HoldingAccount } from "features/holdings/types";
import { AccountCard } from "./AccountCard";
import { FundAdjustments } from "./FundAdjustments";
import { money, pageResults } from "./format";

const PAGE = { page: 1 };

export const Week: React.FC = () => {
  const dispatch = useDispatch();
  const [portfolioId, setPortfolioId] = useState("");
  const [versionId, setVersionId] = useState("");
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const accountsPage = useSelector(selectors.holdings.accounts.list.page(PAGE));
  const cashPage = useSelector(selectors.week.cash(PAGE));
  const positionsPage = useSelector(
    selectors.week.positions({ ...PAGE, open: true }),
  );
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId || undefined }),
  );
  const weeksPage = useSelector(
    selectors.week.weeks({ ...PAGE, portfolio: portfolioId || undefined }),
  );
  const fundVersionsPage = useSelector(
    selectors.week.fundVersions({
      ...PAGE,
      portfolioVersion: versionId || undefined,
    }),
  );
  const sync = useSelector(
    selectors.week.syncPerformance(portfolioId || "none"),
  );
  const created = useSelector(
    selectors.week.createNewVersions(portfolioId || "none"),
  );
  const portfolioTickers = useSelector(
    selectors.week.updatePortfolioTickers(portfolioId || "none"),
  );

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(actions.holdings.accounts.list.fetchPage(PAGE));
    dispatch(actions.week.cash.list.fetchPage(PAGE));
    dispatch(actions.week.positions.list.fetchPage({ ...PAGE, open: true }));
  }, [dispatch]);

  const portfolios = pageResults(portfoliosPage);
  const accounts = pageResults<HoldingAccount>(accountsPage);
  const portfolio =
    portfolios.find((item) => item.id === portfolioId) ?? portfolios[0];

  useEffect(() => {
    if (!portfolioId && portfolios[0]) {
      setPortfolioId(portfolios[0].id);
    }
  }, [portfolioId, portfolios]);

  useEffect(() => {
    if (!portfolio) {
      return;
    }
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolio.id,
      }),
    );
    dispatch(
      actions.week.weeks.list.fetchPage({ ...PAGE, portfolio: portfolio.id }),
    );
  }, [dispatch, portfolio]);

  const versions = pageResults(versionsPage);
  useEffect(() => {
    if (!portfolio) {
      return;
    }
    const belongsHere = versions.every(
      (version) => version.portfolio === portfolio.id,
    );
    if (!belongsHere || versions.length === 0) {
      return;
    }
    const active = versions.find((version) => version.active) ?? versions[0];
    if (!versions.some((version) => version.id === versionId)) {
      setVersionId(active.id);
    }
  }, [versions, versionId, portfolio]);

  useEffect(() => {
    if (!portfolio || !created.isFilled || !created.success) {
      return;
    }
    setVersionId(created.data.id);
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolio.id,
      }),
    );
  }, [created, portfolio, dispatch]);

  useEffect(() => {
    if (!versionId) {
      return;
    }
    dispatch(
      actions.week.fundVersions.list.fetchPage({
        ...PAGE,
        portfolioVersion: versionId,
      }),
    );
  }, [dispatch, versionId]);

  const reloadFunds = useMemo(() => {
    return () => {
      if (!versionId) {
        return;
      }
      dispatch(
        actions.week.fundVersions.list.fetchPage({
          ...PAGE,
          portfolioVersion: versionId,
        }),
      );
    };
  }, [dispatch, versionId]);

  const portfolioAccounts = accounts.filter(
    (account) =>
      portfolio &&
      (account.portfolio === portfolio.id ||
        portfolio.holding_accounts.includes(account.id)),
  );
  const cashRows = pageResults(cashPage);
  const positions = pageResults(positionsPage);
  const weeks = pageResults(weeksPage);
  const fundVersions = pageResults(fundVersionsPage);
  const previous = versions.find((version) => !version.active);

  const refreshPositions = () => {
    dispatch(actions.week.positions.list.fetchPage({ ...PAGE, open: true }));
    dispatch(actions.holdings.accounts.list.fetchPage(PAGE));
    dispatch(actions.week.cash.list.fetchPage(PAGE));
  };

  return (
    <Box
      sx={{ display: "flex", flexDirection: "column", rowGap: 3, padding: 2 }}
    >
      <Typography variant="h5">This week</Typography>
      {!portfoliosPage.isFilled ? (
        <Typography>Loading portfolios…</Typography>
      ) : !portfoliosPage.success ? (
        <Typography>Could not load portfolios.</Typography>
      ) : portfolios.length === 0 ? (
        <Typography>No portfolios yet.</Typography>
      ) : (
        <>
          <TextField
            select
            label="Portfolio"
            size="small"
            value={portfolio?.id ?? ""}
            onChange={(event) => {
              setPortfolioId(event.target.value);
              setVersionId("");
            }}
            sx={{ maxWidth: 360 }}
          >
            {portfolios.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                {item.name}
              </MenuItem>
            ))}
          </TextField>
          {portfolio && (
            <Typography variant="body2">
              Cash {money(portfolio.available_cash)}, positions{" "}
              {money(portfolio.position_value)}, total{" "}
              {money(portfolio.total_value)}.
            </Typography>
          )}

          <Typography variant="h6">Brokerage accounts</Typography>
          {portfolioAccounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              cashRows={cashRows.filter(
                (row) => row.holding_account === account.id,
              )}
              positions={positions.filter(
                (position) => position.holding_account === account.id,
              )}
              onRefresh={refreshPositions}
            />
          ))}

          <Typography variant="h6">Performance</Typography>
          <Box sx={{ display: "flex", columnGap: 1 }}>
            <Button
              variant="outlined"
              disabled={!portfolio}
              onClick={() =>
                portfolio &&
                dispatch(
                  actions.week.updatePortfolioTickers.request({
                    id: portfolio.id,
                  }),
                )
              }
            >
              Update all tickers
            </Button>
            <Button
              variant="contained"
              disabled={!portfolio}
              onClick={() =>
                portfolio &&
                dispatch(
                  actions.week.syncPerformance.request({ id: portfolio.id }),
                )
              }
            >
              Sync performance
            </Button>
            <Button
              variant="text"
              disabled={!portfolio}
              onClick={() =>
                portfolio &&
                dispatch(
                  actions.week.weeks.list.fetchPage({
                    ...PAGE,
                    portfolio: portfolio.id,
                  }),
                )
              }
            >
              Refresh weeks
            </Button>
          </Box>
          {weeks.slice(0, 4).map((week) => (
            <Typography key={week.id} variant="body2">
              Week of {week.date}: profit {money(week.total_profit)}, sales{" "}
              {money(week.sale_profit)}, interest {week.sale_interest ?? "—"}
            </Typography>
          ))}
          {previous && (
            <Typography variant="body2">
              Previous version started {previous.started_at ?? "—"}, ended{" "}
              {previous.ended_at ?? "—"}, change {money(previous.change)} (
              {previous.change_percent ?? "—"}).
            </Typography>
          )}

          <Typography variant="h6">New version and confidence</Typography>
          <Box sx={{ display: "flex", columnGap: 1 }}>
            <Button
              variant="contained"
              disabled={!portfolio}
              onClick={() => {
                if (!portfolio) {
                  return;
                }
                setVersionId("");
                dispatch(
                  actions.week.createNewVersions.request({ id: portfolio.id }),
                );
              }}
            >
              Create new version
            </Button>
            <TextField
              select
              label="Version"
              size="small"
              value={versionId}
              onChange={(event) => setVersionId(event.target.value)}
              sx={{ minWidth: 280 }}
            >
              {versions.map((version) => (
                <MenuItem key={version.id} value={version.id}>
                  {version.active ? "Active" : "Previous"}{" "}
                  {version.started_at ?? version.id}
                </MenuItem>
              ))}
            </TextField>
            <Button variant="text" onClick={reloadFunds}>
              Refresh funds
            </Button>
          </Box>
          {fundVersions.map((fundVersion) => (
            <FundAdjustments
              key={fundVersion.id}
              fundVersion={fundVersion}
              onReload={reloadFunds}
            />
          ))}
          <Button
            variant="outlined"
            onClick={() => {
              const lines = [
                "fund\tticker\taction\tmodify shares\tbudget delta shares\tsuggested change",
              ];
              for (const fundVersion of fundVersions) {
                for (const allocation of fundVersion.allocations) {
                  lines.push(
                    [
                      fundVersion.fund_name,
                      allocation.ticker,
                      allocation.version_action,
                      allocation.modify_shares,
                      allocation.budget_delta_shares ?? "",
                      allocation.suggested_change ?? "",
                    ].join("\t"),
                  );
                }
              }
              void navigator.clipboard.writeText(lines.join("\n"));
            }}
          >
            Copy shopping list
          </Button>
        </>
      )}
      <EndpointAlert
        endpoint={sync}
        successMessage="Performance sync queued."
        showSuccess
      />
      <EndpointAlert
        endpoint={created}
        successMessage="New portfolio version created."
        showSuccess
      />
      <EndpointAlert
        endpoint={portfolioTickers}
        successMessage="Portfolio ticker refresh queued."
        showSuccess
      />
    </Box>
  );
};
