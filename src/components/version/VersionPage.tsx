import React, { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { Box, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { FundVersion, Portfolio, PortfolioVersion } from "features/week/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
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
import { portfolioVersionPath } from "./paths";
import {
  calendarDay,
  fundCurrentValue,
  mergeFundRows,
  moneyDelta,
  startTotal,
  versionCash,
  versionLabel,
  versionMarketValue,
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
  const navigate = useNavigate();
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

  const reload = useCallback(() => {
    dispatch(actions.week.versions.retrieve.request({ id: versionId }));
    dispatch(
      actions.week.fundVersions.list.fetchPage({
        ...PAGE,
        portfolioVersion: versionId,
      }),
    );
  }, [dispatch, versionId]);

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
    reload();
  }, [dispatch, portfolioId, reload]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolioId,
  );
  const version =
    versionEndpoint.isFilled && versionEndpoint.success
      ? versionEndpoint.data
      : null;
  const listedFunds = pageResults<FundVersion>(fundVersionsPage).filter(
    (fund) => fund.portfolio_version === versionId,
  );
  const funds = version
    ? mergeFundRows(version.fund_versions, listedFunds)
    : [];

  if (!versionEndpoint.isFilled) {
    return <Typography>Loading version…</Typography>;
  }
  if (!versionEndpoint.success || !version) {
    return <Typography>Could not load this version.</Typography>;
  }
  if (version.portfolio !== portfolioId) {
    return <Typography>This version is not in the portfolio.</Typography>;
  }

  const cash = versionCash(version);
  const market = versionMarketValue(version);
  const total = versionTotal(cash, market);
  const started = calendarDay(version.started_at);
  const ended = calendarDay(version.ended_at);
  const cashChange = moneyDelta(cash, version.start_cash);
  const marketChange = moneyDelta(market, version.start_value);
  const totalChange = moneyDelta(total, startTotal(version));

  return (
    <ScopeLayout>
      <ScopeCrumbs
        links={[
          { to: "/app", label: "Portfolios" },
          ...(version.parent
            ? [
                {
                  to: portfolioVersionPath(portfolioId, version.parent),
                  label: "Previous version",
                },
              ]
            : []),
        ]}
      />
      <ScopeTitle>
        {version.active ? "This week's plan" : "Version history"}
      </ScopeTitle>
      <PortfolioName>{portfolio?.name ?? "Portfolio"}</PortfolioName>
      <Typography
        variant="body2"
        data-version-status={version.active ? "active" : "closed"}
      >
        {version.active ? "Active" : "Closed"}
        {started ? ` · started ${started}` : ""}
        {ended ? ` · ended ${ended}` : ""}
      </Typography>
      {versions.length > 0 && (
        <TextField
          select
          label="Version"
          size="small"
          value={versionId}
          onChange={(event) =>
            navigate(portfolioVersionPath(portfolioId, event.target.value))
          }
          sx={{ maxWidth: 280 }}
        >
          {versions.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {versionLabel(item)}
            </MenuItem>
          ))}
        </TextField>
      )}
      {!version.active && (
        <Box data-version-summary="">
          <Typography variant="subtitle2">
            <TermLabel hint={terms.versionSummary.hint}>
              {terms.versionSummary.label}
            </TermLabel>
          </Typography>
          <Typography variant="body2">
            {version.version_summary?.trim()
              ? version.version_summary
              : "No summary stored for this version."}
          </Typography>
        </Box>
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
      <Typography variant="h6">Funds</Typography>
      {funds.length === 0 ? (
        <Typography variant="body2">No funds on this version.</Typography>
      ) : (
        funds.map((fund) => (
          <FundVersionRow
            key={fund.id}
            fund={fund}
            currentValue={fundCurrentValue(version, fund)}
            editable={version.active}
            onSaved={reload}
          />
        ))
      )}
    </ScopeLayout>
  );
};
