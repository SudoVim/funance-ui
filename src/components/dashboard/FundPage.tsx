import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Box, Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import { FundActivity, Portfolio, PortfolioVersion } from "features/week/types";
import { money, pageResults, percent } from "components/week/format";
import { BasisFigures } from "./BasisFigures";
import { Figure, Tone } from "./Figure";
import { AllocationBar } from "./AllocationBar";
import { ValueChart } from "./ValueChart";
import { tickerDashboardPath } from "./paths";
import {
  fundChoices,
  fundCostBasis,
  fundPositionValue,
  portfolioValuePoints,
  tickerChoices,
} from "./valueHistory";

const PAGE = { page: 1 };

function toneOf(value: string): Tone {
  const amount = Number(value);
  if (amount > 0) {
    return "up";
  }
  if (amount < 0) {
    return "down";
  }
  return "flat";
}

export function ActivityFigures({ activity }: { activity: FundActivity }) {
  return (
    <>
      <Figure
        marker="purchased"
        label="Purchased"
        value={money(activity.purchased)}
      />
      <Figure
        marker="sales"
        label="Sales"
        value={money(activity.sale_amount)}
      />
      <Figure
        marker="basis"
        label="Net cost basis"
        value={money(activity.net_cost_basis)}
      />
      <Figure
        marker="sale-profit"
        tone={toneOf(activity.sale_profit)}
        label="Sale profit"
        value={money(activity.sale_profit)}
      />
      <Figure
        marker="sale-interest"
        label="Sale interest"
        value={
          activity.sale_interest == null ? "—" : percent(activity.sale_interest)
        }
        detail={activity.sale_interest == null ? "No sales" : "Closed sales"}
      />
      <Figure
        marker="dividends"
        label="Dividends"
        value={money(activity.dividend_revenue)}
      />
      <Figure
        marker="dividend-share"
        label="Of cost basis"
        value={
          activity.dividend_cost_share == null
            ? "—"
            : percent(activity.dividend_cost_share)
        }
        detail={
          activity.dividend_cost_share == null
            ? "No cost basis"
            : "Dividend revenue"
        }
      />
      <Figure
        marker="total-profit"
        tone={toneOf(activity.total_profit)}
        label="Total profit"
        value={money(activity.total_profit)}
        detail="Sale profit and dividends"
      />
    </>
  );
}

export const FundPage: React.FC = () => {
  const { portfolioId = "", fundId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId }),
  );
  const interestEndpoint = useSelector(selectors.week.interest(portfolioId));
  const activityEndpoint = useSelector(
    selectors.week.fundActivity(portfolioId, fundId),
  );

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
    dispatch(actions.week.interest.request({ id: portfolioId }));
    dispatch(actions.week.fundActivity.request({ portfolioId, fundId }));
  }, [dispatch, portfolioId, fundId]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolioId,
  );
  const interest =
    interestEndpoint.isFilled && interestEndpoint.success
      ? interestEndpoint.data
      : null;
  const today = dayjs().format("YYYY-MM-DD");
  const history = portfolioValuePoints(versions, "all", today);
  const known = fundChoices(history);
  const tickerLinks = tickerChoices(history, fundId).map((ticker) => ({
    id: ticker.id,
    name: ticker.name,
    href: tickerDashboardPath(portfolioId, fundId, ticker.name),
  }));
  const fromInterest = interest?.funds.find((fund) => fund.id === fundId);
  const fundName =
    known.find((fund) => fund.id === fundId)?.name ?? fromInterest?.name;
  const rate = fromInterest?.available_interest ?? null;
  const activity =
    activityEndpoint.isFilled && activityEndpoint.success
      ? activityEndpoint.data
      : null;
  const positions = fundPositionValue(versions, fundId);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      <RouterLink to="/app">Portfolios</RouterLink>
      {portfolio && <Typography variant="h6">{portfolio.name}</Typography>}
      {!versionsPage.isFilled ? (
        <Typography>Loading fund…</Typography>
      ) : !fundName ? (
        <Typography>This fund is not in the portfolio.</Typography>
      ) : (
        <>
          <Typography variant="h5">{fundName}</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {positions != null && (
              <Figure
                marker="positions"
                label="Positions"
                value={money(positions)}
              />
            )}
            <BasisFigures
              value={positions}
              basis={fundCostBasis(versions, fundId)}
            />
            {interestEndpoint.isFilled && interestEndpoint.success && (
              <Figure
                marker="interest"
                label="Available interest"
                value={rate == null ? "—" : percent(rate)}
                detail={
                  rate == null ? "No open lots" : "Open lots in this fund"
                }
              />
            )}
            {activity && <ActivityFigures activity={activity} />}
          </Box>
          {interestEndpoint.isFilled && !interestEndpoint.success && (
            <Typography variant="caption">
              Available interest is unavailable.
            </Typography>
          )}
          {activityEndpoint.isFilled && !activityEndpoint.success && (
            <Typography variant="caption">
              Fund activity is unavailable.
            </Typography>
          )}
          <AllocationBar
            versions={versions}
            fundId={fundId}
            fundLinks={tickerLinks}
          />
          <ValueChart
            versions={versions}
            loading={!versionsPage.isFilled}
            fundId={fundId}
            fundName={fundName}
            fundLinks={tickerLinks}
          />
        </>
      )}
    </Box>
  );
};
