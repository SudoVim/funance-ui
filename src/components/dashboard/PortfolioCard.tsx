import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Divider } from "@mui/material";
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
import { Figure } from "./Figure";
import { fundChoices, portfolioValuePoints } from "./valueHistory";
import { fundDashboardPath, withRange } from "./paths";
import {
  portfolioVersionPath,
  portfolioVersionsPath,
} from "components/version/paths";
import { shoppingListPath } from "components/shopping/paths";
import { Link as RouterLink } from "react-router";
import { tapTargetSx } from "components/utils/tapTarget";
import { useHoldingRange } from "./range";
import { weeksInRange } from "./valueHistory";
import {
  FigureRow,
  HoldingSummary,
  PortfolioName,
  ScopeCharts,
  ScopeLayout,
} from "./scope";
import { PortfolioDriftPanel } from "components/drift/PortfolioDriftPanel";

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

  const today = dayjs().format("YYYY-MM-DD");
  const { range, rangeHref } = useHoldingRange();
  const weeks = weeksInRange(
    pageResults(weeksPage).filter((week) => week.portfolio === portfolio.id),
    range,
    today,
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
    href: withRange(fundDashboardPath(portfolio.id, fund.id), range),
  }));

  const profitWord =
    result?.direction === "up"
      ? "Up"
      : result?.direction === "down"
        ? "Down"
        : "Flat";

  return (
    <ScopeLayout>
      <Divider />
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          columnGap: 2,
          rowGap: 1,
          flexWrap: "wrap",
        }}
      >
        <PortfolioName>{portfolio.name}</PortfolioName>
        <Box
          sx={{
            display: "flex",
            columnGap: 2,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <Box
            component={RouterLink}
            to={
              portfolio.active_version
                ? portfolioVersionPath(portfolio.id, portfolio.active_version)
                : portfolioVersionsPath(portfolio.id)
            }
            sx={tapTargetSx}
          >
            {portfolio.active_version ? "Active version" : "Versions"}
          </Box>
          <Box
            component={RouterLink}
            to={shoppingListPath(portfolio.id)}
            sx={tapTargetSx}
          >
            Shopping list
          </Box>
        </Box>
      </Box>
      <HoldingSummary
        before={
          <Figure {...terms.cash} value={money(portfolio.available_cash)} />
        }
        value={portfolio.position_value}
        afterValue={
          <Figure
            {...terms.totalValue}
            value={money(portfolio.total_value)}
            tone="up"
          />
        }
        basis={portfolio.cost_basis}
        filled={interestEndpoint.isFilled}
        success={interestEndpoint.isFilled && interestEndpoint.success}
        rate={rate}
        held="Shares you still hold"
        after={
          result && (
            <Figure
              marker="weeks"
              tone={result.direction}
              {...terms.realizedProfit}
              value={`${profitWord} ${money(result.amount)}`}
              detail={`across ${result.count === 1 ? "1 week" : `${result.count} weeks`}`}
            />
          )
        }
      />
      <ScopeCharts
        versions={versions}
        loading={versionsLoading}
        today={today}
        links={fundLinks}
        range={range}
        rangeHref={rangeHref}
      />
      {highlights && (
        <FigureRow>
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
        </FigureRow>
      )}
      <PerformanceChart weeks={weeks} loading={!weeksPage.isFilled} />
      <PortfolioDriftPanel
        portfolioId={portfolio.id}
        activeVersionId={portfolio.active_version}
      />
    </ScopeLayout>
  );
};
