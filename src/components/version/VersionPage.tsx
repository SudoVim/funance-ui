import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Alert, Box, Button, Chip, Typography } from "@mui/material";
import { getError } from "features/api/request";
import { actions, selectors } from "features";
import { FundVersion, Portfolio, PortfolioVersion } from "features/week/types";
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import {
  PortfolioName,
  ScopeCrumbs,
  ScopeLayout,
  ScopeTitle,
} from "components/dashboard/scope";
import { money, pageResults } from "components/week/format";
import { FundVersionRow } from "./FundVersionRow";
import { useHeldPage, useHeldRetrieve } from "./heldRetrieve";
import { VersionPageSkeleton } from "./PageSkeletons";
import { VersionSummary } from "./VersionSummary";
import { VersionActivityPanel } from "./VersionActivityPanel";
import { PortfolioDriftPanel } from "components/drift/PortfolioDriftPanel";
import { shoppingListPath } from "components/shopping/paths";
import { tapTargetSx } from "components/utils/tapTarget";
import { portfolioVersionPath } from "./paths";
import { tradeWindowAsOfForFundVersions } from "./tradeWindowWarning";
import { overlayFundVersions, overlayNestedFunds } from "./savedRows";
import {
  fundCurrentValue,
  mergeFundRows,
  moneyDelta,
  neighborVersions,
  sortFundsByChange,
  startTotal,
  versionCash,
  versionCommitted,
  versionLabel,
  versionMarketValue,
  versionPlanningEditable,
  versionTotal,
} from "./versionView";

const PAGE = { page: 1 };

function toneFor(delta: number | null): "up" | "down" | "flat" {
  if (delta == null || delta === 0) {
    return "flat";
  }
  return delta > 0 ? "up" : "down";
}

function changeDetail(delta: number | null): string | undefined {
  if (delta == null) {
    return undefined;
  }
  return `${delta > 0 ? "+" : ""}${money(delta)} from start`;
}

export const VersionPage: React.FC = () => {
  const { portfolioId = "", versionId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionEndpoint = useSelector(selectors.week.version(versionId));
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId }),
  );
  const fundVersionsPage = useSelector(
    selectors.week.fundVersions({
      ...PAGE,
      portfolioVersion: versionId,
    }),
  );
  const commitEndpoint = useSelector(
    selectors.week.commitPortfolioVersion(versionId),
  );

  const refreshAfterSave = useRef(false);
  const committedHere = useRef(false);
  const fundVersionsForTradeWindowRef = useRef<
    Array<{
      allocations?: Array<{ version_action?: string | null }>;
    }>
  >([]);
  const [savedFunds, setSavedFunds] = useState<Record<string, FundVersion>>({});

  useEffect(() => {
    if (fundVersionsPage.isFilled && fundVersionsPage.success) {
      fundVersionsForTradeWindowRef.current =
        pageResults<FundVersion>(fundVersionsPage);
    }
  }, [fundVersionsPage]);

  const reload = useCallback(() => {
    const as_of = tradeWindowAsOfForFundVersions(
      fundVersionsForTradeWindowRef.current,
    );
    dispatch(actions.week.versions.retrieve.request({ id: versionId }));
    dispatch(
      actions.week.fundVersions.list.fetchPage({
        ...PAGE,
        portfolioVersion: versionId,
        as_of,
      }),
    );
  }, [dispatch, versionId]);

  const onFundSaved = useCallback(
    (saved: FundVersion) => {
      setSavedFunds((current) => ({ ...current, [saved.id]: saved }));
      refreshAfterSave.current = true;
      reload();
    },
    [reload],
  );

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    reload();
  }, [dispatch, portfolioId, reload]);

  useEffect(() => {
    if (!fundVersionsPage.isFilled || !fundVersionsPage.success) {
      return;
    }
    const funds = pageResults<FundVersion>(fundVersionsPage);
    if (funds.length === 0) {
      return;
    }
    const expectedAsOf = tradeWindowAsOfForFundVersions(funds);
    const asOfFromApi = funds[0]?.trade_window_as_of;
    if (asOfFromApi == null || asOfFromApi === expectedAsOf) {
      return;
    }
    dispatch(
      actions.week.fundVersions.list.fetchPage({
        ...PAGE,
        portfolioVersion: versionId,
        as_of: expectedAsOf,
      }),
    );
  }, [dispatch, fundVersionsPage, versionId]);

  const liveVersion =
    versionEndpoint.isFilled && versionEndpoint.success
      ? versionEndpoint.data
      : null;
  const liveFundVersions =
    fundVersionsPage.isFilled && fundVersionsPage.success
      ? fundVersionsPage
      : null;
  const version = useHeldRetrieve(versionEndpoint, versionId);
  const heldFundVersionsPage = useHeldPage(fundVersionsPage, versionId);
  const versionReady = version != null && version.portfolio === portfolioId;

  useEffect(() => {
    setSavedFunds({});
    refreshAfterSave.current = false;
    committedHere.current = false;
    dispatch(actions.week.commitPortfolioVersion.clear({ id: versionId }));
  }, [dispatch, versionId]);

  useEffect(() => {
    if (!commitEndpoint.isFilled || !commitEndpoint.success) {
      if (commitEndpoint.isFilled && !commitEndpoint.success) {
        committedHere.current = false;
      }
      return;
    }
    if (!committedHere.current) {
      return;
    }
    committedHere.current = false;
    reload();
    dispatch(actions.week.commitPortfolioVersion.clear({ id: versionId }));
  }, [commitEndpoint, dispatch, reload, versionId]);

  useEffect(() => {
    if (!refreshAfterSave.current || !liveVersion || !liveFundVersions) {
      return;
    }
    refreshAfterSave.current = false;
    setSavedFunds({});
  }, [liveFundVersions, liveVersion]);

  useEffect(() => {
    if (!versionReady) {
      return;
    }
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
  }, [dispatch, portfolioId, versionReady]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (item) => item.portfolio === portfolioId,
  );
  const listedFunds = overlayFundVersions(
    pageResults<FundVersion>(heldFundVersionsPage).filter(
      (fund) => fund.portfolio_version === versionId,
    ),
    savedFunds,
  );
  const funds = version
    ? sortFundsByChange(
        version,
        mergeFundRows(
          overlayNestedFunds(version.fund_versions, savedFunds),
          listedFunds,
        ),
      )
    : [];

  if (!version) {
    if (!versionEndpoint.isFilled) {
      return <VersionPageSkeleton />;
    }
    return <Typography>Could not load this version.</Typography>;
  }
  if (version.portfolio !== portfolioId) {
    return <Typography>This version is not in the portfolio.</Typography>;
  }

  const cash = versionCash(version);
  const market = versionMarketValue(version);
  const total = versionTotal(cash, market);
  const cashChange = moneyDelta(cash, version.start_cash);
  const marketChange = moneyDelta(market, version.start_value);
  const totalChange = moneyDelta(total, startTotal(version));
  const neighbors = neighborVersions(versions, version);
  const previousPath = neighbors.previous
    ? portfolioVersionPath(portfolioId, neighbors.previous.id)
    : version.parent
      ? portfolioVersionPath(portfolioId, version.parent)
      : null;
  const nextPath = neighbors.next
    ? portfolioVersionPath(portfolioId, neighbors.next.id)
    : null;
  const planningEditable = versionPlanningEditable(version);
  const locked = versionCommitted(version);
  const commitError =
    commitEndpoint.isFilled && !commitEndpoint.success
      ? (getError(commitEndpoint.errorData) ?? "Could not lock this version.")
      : null;
  const committing = commitEndpoint.isLoading === true;

  return (
    <ScopeLayout>
      <ScopeCrumbs links={[{ to: "/app", label: "Portfolios" }]} />
      <ScopeTitle>{versionLabel(version)}</ScopeTitle>
      {locked && version.active && (
        <Chip label="Locked" size="small" color="default" variant="outlined" />
      )}
      <PortfolioName>{portfolio?.name ?? "Portfolio"}</PortfolioName>
      {version.active && planningEditable && (
        <Button
          variant="contained"
          disabled={committing}
          sx={tapTargetSx}
          onClick={() => {
            committedHere.current = true;
            dispatch(
              actions.week.commitPortfolioVersion.request({ id: versionId }),
            );
          }}
        >
          Lock version
        </Button>
      )}
      {commitError && (
        <Alert severity="error" sx={{ width: "100%" }}>
          {commitError}
        </Alert>
      )}
      {version.active && (
        <Box
          component={RouterLink}
          to={shoppingListPath(portfolioId)}
          sx={tapTargetSx}
        >
          Shopping list
        </Box>
      )}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {previousPath ? (
          <Button component={RouterLink} to={previousPath} variant="outlined">
            Previous
          </Button>
        ) : (
          <Button variant="outlined" disabled>
            Previous
          </Button>
        )}
        {nextPath ? (
          <Button component={RouterLink} to={nextPath} variant="outlined">
            Next
          </Button>
        ) : (
          <Button variant="outlined" disabled>
            Next
          </Button>
        )}
      </Box>
      {!version.active && (
        <VersionSummary
          text={version.version_summary}
          tone={toneFor(totalChange)}
        />
      )}
      <FigureRow>
        <Figure
          {...terms.cash}
          value={money(cash)}
          detail={changeDetail(cashChange)}
          tone={toneFor(cashChange)}
          marker="cash"
        />
        <Figure
          {...terms.marketValue}
          value={money(market)}
          detail={changeDetail(marketChange)}
          tone={toneFor(marketChange)}
          marker="market"
        />
        <Figure
          {...terms.totalValue}
          value={money(total)}
          detail={changeDetail(totalChange)}
          tone={toneFor(totalChange)}
          marker="total"
        />
      </FigureRow>
      <FigureRow>
        <Figure
          {...terms.saleRevenue}
          value={money(version.sale_revenue)}
          marker="sale-revenue"
        />
        <Figure
          {...terms.dividendRevenue}
          value={money(version.dividend_revenue)}
          marker="dividend-revenue"
        />
        <Figure
          {...terms.costBasisChange}
          value={money(version.cost_basis_change)}
          tone={toneFor(
            version.cost_basis_change == null
              ? null
              : Number(version.cost_basis_change),
          )}
          marker="cost-basis-change"
        />
        <Figure
          {...terms.valueChangeExBasis}
          value={money(version.value_change_ex_basis)}
          tone={toneFor(
            version.value_change_ex_basis == null
              ? null
              : Number(version.value_change_ex_basis),
          )}
          marker="value-change-ex-basis"
        />
      </FigureRow>
      <VersionActivityPanel
        key={versionId}
        versionId={versionId}
        funds={funds.map((fund) => ({
          fundId: fund.fund,
          fundName: fund.fund_name,
        }))}
      />
      {version.active && (
        <PortfolioDriftPanel
          portfolioId={portfolioId}
          activeVersionId={versionId}
        />
      )}
      <Typography variant="h6">Funds</Typography>
      {funds.length === 0 ? (
        <Typography variant="body2">No funds on this version.</Typography>
      ) : (
        funds.map((fund) => (
          <FundVersionRow
            key={fund.id}
            fund={fund}
            currentValue={fundCurrentValue(version, fund)}
            editable={planningEditable}
            portfolioId={portfolioId}
            versionId={versionId}
            onSaved={onFundSaved}
          />
        ))
      )}
    </ScopeLayout>
  );
};
