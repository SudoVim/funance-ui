import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Divider, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { FundVersion, Portfolio, PortfolioVersion } from "features/week/types";
import { PerformanceChart } from "components/week/PerformanceChart";
import { money, pageResults } from "components/week/format";
import { latestAction, performanceSummary, weekSpan } from "./summary";
import { AllocationBar } from "./AllocationBar";
import { ValueChart } from "./ValueChart";

const PAGE = { page: 1 };

export type Props = {
  portfolio: Portfolio;
};

export const PortfolioCard: React.FC<Props> = ({ portfolio }) => {
  const dispatch = useDispatch();
  const weeksPage = useSelector(
    selectors.week.weeks({ ...PAGE, portfolio: portfolio.id }),
  );
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolio.id }),
  );
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolio.id,
  );
  const activeVersion =
    versions.find((version) => version.active) ?? versions[0];
  const activeVersionId = activeVersion?.id ?? "";
  const fundVersionsPage = useSelector(
    selectors.week.fundVersions({
      ...PAGE,
      portfolioVersion: activeVersionId || undefined,
    }),
  );

  useEffect(() => {
    dispatch(
      actions.week.weeks.list.fetchPage({ ...PAGE, portfolio: portfolio.id }),
    );
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolio.id,
      }),
    );
  }, [dispatch, portfolio.id]);

  useEffect(() => {
    if (!activeVersionId) {
      return;
    }
    dispatch(
      actions.week.fundVersions.list.fetchPage({
        ...PAGE,
        portfolioVersion: activeVersionId,
      }),
    );
  }, [dispatch, activeVersionId]);

  const weeks = pageResults(weeksPage).filter(
    (week) => week.portfolio === portfolio.id,
  );
  const fundVersions = pageResults<FundVersion>(fundVersionsPage).filter(
    (fundVersion) => fundVersion.portfolio_version === activeVersionId,
  );
  const summary = performanceSummary(weeks);
  const span = weekSpan(weeks);
  const actionReady =
    versionsPage.isFilled && (!activeVersionId || fundVersionsPage.isFilled);
  const action = latestAction(fundVersions);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      <Divider />
      <Typography variant="h6">{portfolio.name}</Typography>
      <Typography variant="body2">
        Cash {money(portfolio.available_cash)}, positions{" "}
        {money(portfolio.position_value)}, total {money(portfolio.total_value)}.
      </Typography>
      {summary && <Typography variant="body2">{summary}</Typography>}
      <Typography variant="body2">
        Latest action:{" "}
        {!actionReady ? "Loading…" : (action ?? "No action on this version.")}
      </Typography>
      <AllocationBar versions={versions} />
      <ValueChart versions={versions} loading={!versionsPage.isFilled} />
      {span && (
        <Typography variant="body2" data-weeks="">
          {span}
        </Typography>
      )}
      <PerformanceChart weeks={weeks} loading={!weeksPage.isFilled} />
    </Box>
  );
};
