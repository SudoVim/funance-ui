import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { EndpointAlert } from "components/utils/alerts";
import { HoldingAccount } from "features/holdings/types";
import { AccountCard } from "./AccountCard";
import { PerformanceChart } from "./PerformanceChart";
import { money, pageResults } from "./format";
import {
  ACCOUNTS,
  PERFORMANCE,
  VERSION,
  WEEK_STEPS,
  weekStepId,
  weekStepPath,
} from "./steps";
import { StepLinks, WizardNav } from "./WizardNav";
import { getError } from "features/api/request";
import { portfolioVersionPath } from "components/version/paths";
import { VersionStepPanel } from "./VersionStepPanel";
import { versionPlanningEditable } from "components/version/versionView";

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
  const navigate = useNavigate();
  const { step } = useParams();
  const activeId = weekStepId(step);
  const [portfolioId, setPortfolioId] = useState("");
  const [versionId, setVersionId] = useState("");
  const skipScroll = useRef(true);
  const createdHere = useRef(false);
  const committedHere = useRef(false);
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const accountsPage = useSelector(selectors.holdings.accounts.list.page(PAGE));
  const cashPage = useSelector(selectors.week.cash(PAGE));
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId || undefined }),
  );
  const weeksPage = useSelector(
    selectors.week.weeks({ ...PAGE, portfolio: portfolioId || undefined }),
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

  const versions = pageResults(versionsPage);
  const activeVersion = versions.find((version) => version.active) ?? undefined;
  const activeVersionId = activeVersion?.id ?? "";
  const commitEndpoint = useSelector(
    selectors.week.commitPortfolioVersion(activeVersionId || "none"),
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

  const selectedVersionId =
    versionId ||
    versions.find((version) => version.active)?.id ||
    versions[0]?.id ||
    "";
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
    if (
      !createdHere.current ||
      !portfolio ||
      !created.isFilled ||
      !created.success
    ) {
      return;
    }
    createdHere.current = false;
    setVersionId(created.data.id);
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolio.id,
      }),
    );
    dispatch(actions.week.createNewVersions.clear({ id: portfolio.id }));
    navigate(portfolioVersionPath(portfolio.id, created.data.id));
  }, [created, portfolio, dispatch, navigate]);

  useEffect(() => {
    committedHere.current = false;
    if (activeVersionId) {
      dispatch(
        actions.week.commitPortfolioVersion.clear({ id: activeVersionId }),
      );
    }
  }, [dispatch, activeVersionId]);

  useEffect(() => {
    if (!commitEndpoint.isFilled || !commitEndpoint.success) {
      if (commitEndpoint.isFilled && !commitEndpoint.success) {
        committedHere.current = false;
      }
      return;
    }
    if (!committedHere.current || !portfolio) {
      return;
    }
    committedHere.current = false;
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolio.id,
      }),
    );
    dispatch(
      actions.week.commitPortfolioVersion.clear({ id: activeVersionId }),
    );
  }, [commitEndpoint, dispatch, portfolio, activeVersionId]);

  useEffect(() => {
    if (step !== activeId) {
      navigate(weekStepPath(activeId), { replace: true });
    }
  }, [step, activeId, navigate]);

  const cashRows = useRetainedResults(cashPage);
  const weeks = pageResults(weeksPage);
  const portfolioAccounts = accounts.filter(
    (account) =>
      portfolio &&
      (account.portfolio === portfolio.id ||
        portfolio.holding_accounts.includes(account.id)),
  );

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [activeId]);

  const refreshPositions = () => {
    dispatch(actions.holdings.accounts.list.fetchPage(PAGE));
    dispatch(actions.week.cash.list.fetchPage(PAGE));
  };

  const rowSx = {
    display: "flex",
    columnGap: 1,
    rowGap: 1,
    flexWrap: "wrap",
    alignItems: "center",
  } as const;

  const portfolioSelectSx = {
    minWidth: 0,
    width: { xs: "100%", sm: 240 },
    maxWidth: { xs: "100%", sm: 360 },
  } as const;

  const lockError =
    commitEndpoint.isFilled && !commitEndpoint.success
      ? (getError(commitEndpoint.errorData) ?? "Could not lock this version.")
      : null;
  const locking = commitEndpoint.isLoading === true;

  const rollover = () => {
    if (!portfolio) {
      return;
    }
    createdHere.current = true;
    setVersionId("");
    dispatch(
      actions.week.createNewVersions.request({
        id: portfolio.id,
      }),
    );
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        rowGap: 3,
        px: { xs: 0, sm: 2 },
        py: 2,
        minWidth: 0,
      }}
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
                if (activeId !== ACCOUNTS) {
                  navigate(weekStepPath(ACCOUNTS));
                }
              }}
              sx={portfolioSelectSx}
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
              <TermLabel hint={terms.cash.hint}>{terms.cash.label}</TermLabel>{" "}
              {money(portfolio.available_cash)},{" "}
              <TermLabel hint={terms.marketValue.hint}>
                {terms.marketValue.label}
              </TermLabel>{" "}
              {money(portfolio.position_value)},{" "}
              <TermLabel hint={terms.totalValue.hint}>
                {terms.totalValue.label}
              </TermLabel>{" "}
              {money(portfolio.total_value)}.
            </Typography>
          )}
          <WizardNav steps={WEEK_STEPS} activeId={activeId} />
          <StepPanel active={activeId === ACCOUNTS}>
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
          <StepPanel active={activeId === PERFORMANCE}>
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
            <PerformanceChart weeks={weeks} loading={!weeksPage.isFilled} />
          </StepPanel>
          <StepPanel active={activeId === VERSION}>
            {portfolio && (
              <VersionStepPanel
                portfolioId={portfolio.id}
                activeVersion={activeVersion}
                versions={versions}
                selectedVersionId={selectedVersionId}
                onSelectedVersionIdChange={setVersionId}
                rolloverDisabled={!portfolio}
                onRollover={rollover}
                onLockVersion={() => {
                  if (
                    !activeVersionId ||
                    !activeVersion ||
                    !versionPlanningEditable(activeVersion)
                  ) {
                    return;
                  }
                  committedHere.current = true;
                  dispatch(
                    actions.week.commitPortfolioVersion.request({
                      id: activeVersionId,
                    }),
                  );
                }}
                locking={locking}
                lockError={lockError}
              />
            )}
          </StepPanel>
          <StepLinks steps={WEEK_STEPS} activeId={activeId} />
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
