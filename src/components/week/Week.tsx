import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { EndpointAlert } from "components/utils/alerts";
import { HoldingAccount } from "features/holdings/types";
import { FundVersion } from "features/week/types";
import { AccountCard } from "./AccountCard";
import { FundAdjustments } from "./FundAdjustments";
import { money, pageResults } from "./format";
import { StepLinks, WizardNav, WizardStep } from "./WizardNav";

const PAGE = { page: 1 };

function useRetainedResults<T>(page: {
  isFilled: boolean;
  success?: boolean;
  data?: { results: T[] };
}) {
  const retained = useRef<T[] | null>(null);
  const current = pageResults<T>(page);
  if (page.isFilled && page.success) {
    retained.current = current;
    return current;
  }
  return retained.current ?? current;
}

const ACCOUNTS = "accounts";
const PERFORMANCE = "performance";
const VERSION = "version";
const SHOPPING = "shopping";

function fundStepId(id: string) {
  return `fund:${id}`;
}

function shoppingText(fundVersions: FundVersion[]) {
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
  return lines.join("\n");
}

function StepPanel({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box
      component="section"
      hidden={!active}
      aria-hidden={!active}
      sx={
        active
          ? { display: "flex", flexDirection: "column", rowGap: 2 }
          : undefined
      }
    >
      {children}
    </Box>
  );
}

export const Week: React.FC = () => {
  const dispatch = useDispatch();
  const [portfolioId, setPortfolioId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [stepId, setStepId] = useState(ACCOUNTS);
  const skipScroll = useRef(true);
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const accountsPage = useSelector(selectors.holdings.accounts.list.page(PAGE));
  const cashPage = useSelector(selectors.week.cash(PAGE));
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
  }, [dispatch]);

  const portfolios = pageResults(portfoliosPage);
  const accounts = useRetainedResults<HoldingAccount>(accountsPage);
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

  const cashRows = useRetainedResults(cashPage);
  const weeks = pageResults(weeksPage);
  const fundVersions = pageResults(fundVersionsPage);
  const previous = versions.find((version) => !version.active);
  const portfolioAccounts = accounts.filter(
    (account) =>
      portfolio &&
      (account.portfolio === portfolio.id ||
        portfolio.holding_accounts.includes(account.id)),
  );

  const steps = useMemo(() => {
    const fundSteps: WizardStep[] = fundVersions.map((fundVersion) => ({
      id: fundStepId(fundVersion.id),
      label: fundVersion.fund_name,
    }));
    return [
      { id: ACCOUNTS, label: "Accounts" },
      { id: PERFORMANCE, label: "Performance" },
      { id: VERSION, label: "Version" },
      ...fundSteps,
      { id: SHOPPING, label: "Shopping list" },
    ];
  }, [fundVersions]);

  const activeStep =
    steps.find((step) => step.id === stepId) ??
    steps.find((step) => step.id === VERSION) ??
    steps[0];

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [activeStep.id]);

  const refreshPositions = () => {
    dispatch(actions.holdings.accounts.list.fetchPage(PAGE));
    dispatch(actions.week.cash.list.fetchPage(PAGE));
  };

  const copyShoppingList = () => {
    void navigator.clipboard.writeText(shoppingText(fundVersions));
  };

  const rowSx = {
    display: "flex",
    columnGap: 1,
    rowGap: 1,
    flexWrap: "wrap",
    alignItems: "center",
  } as const;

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
          <Box sx={rowSx}>
            <TextField
              select
              label="Portfolio"
              size="small"
              value={portfolio?.id ?? ""}
              onChange={(event) => {
                setPortfolioId(event.target.value);
                setVersionId("");
                setStepId(ACCOUNTS);
              }}
              sx={{ minWidth: 240, maxWidth: 360 }}
            >
              {portfolios.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.name}
                </MenuItem>
              ))}
            </TextField>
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
              Update tickers
            </Button>
          </Box>
          {portfolio && (
            <Typography variant="body2">
              Cash {money(portfolio.available_cash)}, positions{" "}
              {money(portfolio.position_value)}, total{" "}
              {money(portfolio.total_value)}.
            </Typography>
          )}
          <WizardNav
            steps={steps}
            activeId={activeStep.id}
            onSelect={setStepId}
          />
          <StepPanel active={activeStep.id === ACCOUNTS}>
            <Typography variant="h6">Brokerage accounts</Typography>
            {portfolioAccounts.length === 0 ? (
              <Typography variant="body2">
                No brokerage accounts on this portfolio.
              </Typography>
            ) : (
              portfolioAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  cashRows={cashRows.filter(
                    (row) => row.holding_account === account.id,
                  )}
                  onRefresh={refreshPositions}
                />
              ))
            )}
          </StepPanel>
          <StepPanel active={activeStep.id === PERFORMANCE}>
            <Typography variant="h6">Performance</Typography>
            <Box sx={rowSx}>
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
          </StepPanel>
          <StepPanel active={activeStep.id === VERSION}>
            <Typography variant="h6">New version and confidence</Typography>
            <Box sx={rowSx}>
              <Button
                variant="contained"
                disabled={!portfolio}
                onClick={() => {
                  if (!portfolio) {
                    return;
                  }
                  setVersionId("");
                  dispatch(
                    actions.week.createNewVersions.request({
                      id: portfolio.id,
                    }),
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
            {fundVersions.length === 0 && (
              <Typography variant="body2">
                Create or choose a version to edit its funds.
              </Typography>
            )}
          </StepPanel>
          {fundVersions.map((fundVersion) => (
            <StepPanel
              key={fundVersion.id}
              active={activeStep.id === fundStepId(fundVersion.id)}
            >
              <FundAdjustments
                fundVersion={fundVersion}
                onReload={reloadFunds}
              />
            </StepPanel>
          ))}
          <StepPanel active={activeStep.id === SHOPPING}>
            <Typography variant="h6">Shopping list</Typography>
            {fundVersions.every(
              (fundVersion) => fundVersion.allocations.length === 0,
            ) ? (
              <Typography variant="body2">
                No allocations to copy yet.
              </Typography>
            ) : (
              fundVersions.map((fundVersion) =>
                fundVersion.allocations.map((allocation) => (
                  <Typography key={allocation.id} variant="body2">
                    {fundVersion.fund_name} · {allocation.ticker}:{" "}
                    {allocation.version_action}, {allocation.modify_shares}{" "}
                    shares, suggested {money(allocation.suggested_change)}
                  </Typography>
                )),
              )
            )}
            <Button
              variant="outlined"
              onClick={copyShoppingList}
              sx={{ alignSelf: "flex-start" }}
            >
              Copy shopping list
            </Button>
          </StepPanel>
          <StepLinks
            steps={steps}
            activeId={activeStep.id}
            onSelect={setStepId}
          />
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
