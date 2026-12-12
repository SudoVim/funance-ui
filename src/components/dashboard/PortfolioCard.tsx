import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Divider, Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import {
  AvailableInterest,
  Portfolio,
  PortfolioVersion,
} from "features/week/types";
import { PerformanceChart } from "components/week/PerformanceChart";
import { terms } from "components/terms";
import { money, pageResults, percent } from "components/week/format";
import { performanceResult, weekHighlights } from "./summary";
import { AllocationBar } from "./AllocationBar";
import { BasisFigures } from "./BasisFigures";
import { Figure } from "./Figure";
import { ValueChart } from "./ValueChart";
import { fundChoices, portfolioValuePoints } from "./valueHistory";
import { fundDashboardPath } from "./paths";

const PAGE = { page: 1 };

export type Props = {
  portfolio: Portfolio;
};

function listedFunds(
  versions: PortfolioVersion[],
  interest: AvailableInterest | null,
) {
  const names = new Map<string, string>();
  const today = dayjs().format("YYYY-MM-DD");
  for (const fund of fundChoices(
    portfolioValuePoints(versions, "all", today),
  )) {
    names.set(fund.id, fund.name);
  }
  for (const fund of interest?.funds ?? []) {
    names.set(fund.id, fund.name);
  }
  return [...names.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function openInterest(
  interest: AvailableInterest | null,
  fundId: string | null,
): string | null {
  if (!interest) {
    return null;
  }
  if (!fundId) {
    return interest.available_interest;
  }
  return (
    interest.funds.find((fund) => fund.id === fundId)?.available_interest ??
    null
  );
}

export const PortfolioCard: React.FC<Props> = ({ portfolio }) => {
  const dispatch = useDispatch();
  const weeksPage = useSelector(
    selectors.week.weeks({ ...PAGE, portfolio: portfolio.id }),
  );
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolio.id }),
  );
  const interestEndpoint = useSelector(selectors.week.interest(portfolio.id));
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolio.id,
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
    dispatch(actions.week.interest.request({ id: portfolio.id }));
  }, [dispatch, portfolio.id]);

  const weeks = pageResults(weeksPage).filter(
    (week) => week.portfolio === portfolio.id,
  );
  const result = performanceResult(weeks);
  const highlights = weekHighlights(weeks);
  const interest =
    interestEndpoint.isFilled && interestEndpoint.success
      ? interestEndpoint.data
      : null;
  const funds = listedFunds(versions, interest);
  const rate = openInterest(interest, null);
  const versionsLoading = !versionsPage.isFilled;
  const fundLinks = funds.map((fund) => ({
    id: fund.id,
    name: fund.name,
    href: fundDashboardPath(portfolio.id, fund.id),
  }));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      <Divider />
      <Typography variant="h6">{portfolio.name}</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Figure {...terms.cash} value={money(portfolio.available_cash)} />
        <Figure
          {...terms.marketValue}
          value={money(portfolio.position_value)}
        />
        <Figure
          {...terms.totalValue}
          value={money(portfolio.total_value)}
          tone="up"
        />
        <BasisFigures
          value={portfolio.position_value}
          basis={portfolio.cost_basis}
        />
        {interestEndpoint.isFilled && interestEndpoint.success && (
          <Figure
            {...terms.annualizedReturn}
            marker="interest"
            value={rate == null ? "—" : percent(rate)}
            detail={rate == null ? "No shares held" : "Shares you still hold"}
          />
        )}
        {interestEndpoint.isFilled && !interestEndpoint.success && (
          <Typography variant="caption">
            {terms.annualizedReturn.label} is unavailable.
          </Typography>
        )}
        {result && (
          <Figure
            marker="weeks"
            tone={result.direction}
            {...terms.realizedProfit}
            value={`${result.direction === "up" ? "Up" : result.direction === "down" ? "Down" : "Flat"} ${money(result.amount)}`}
            detail={`across ${result.count === 1 ? "1 week" : `${result.count} weeks`}`}
          />
        )}
      </Box>
      <AllocationBar versions={versions} fundLinks={fundLinks} />
      <ValueChart
        versions={versions}
        loading={versionsLoading}
        fundLinks={fundLinks}
      />
      {highlights && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {highlights.best && (
            <Figure
              marker="best"
              tone="up"
              {...terms.bestWeek}
              value={money(highlights.best.profit)}
              detail={dayjs(highlights.best.date).format("MMM D, YY")}
            />
          )}
          {highlights.worst && (
            <Figure
              marker="worst"
              tone={highlights.worst.profit < 0 ? "down" : "flat"}
              {...terms.worstWeek}
              value={money(highlights.worst.profit)}
              detail={dayjs(highlights.worst.date).format("MMM D, YY")}
            />
          )}
          {highlights.yieldRate != null && (
            <Figure
              marker="yield"
              {...terms.weekYield}
              value={percent(highlights.yieldRate)}
            />
          )}
        </Box>
      )}
      <PerformanceChart weeks={weeks} loading={!weeksPage.isFilled} />
    </Box>
  );
};
