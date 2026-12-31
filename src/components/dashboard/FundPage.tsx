import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import { Portfolio, PortfolioVersion } from "features/week/types";
import { pageResults } from "components/week/format";
import { RecentActivityPanel } from "components/version/RecentActivityPanel";
import { localCalendarDay } from "components/version/confidenceView";
import { tickerDashboardPath, withRange } from "./paths";
import { useHoldingRange } from "./range";
import { HoldingPage, HoldingSummary, ScopeCharts } from "./scope";
import {
  fundChoices,
  fundCostBasis,
  fundPositionValue,
  portfolioValuePoints,
  tickerChoices,
} from "./valueHistory";

const PAGE = { page: 1 };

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
  const { range, rangeHref } = useHoldingRange();
  const tickerLinks = tickerChoices(history, fundId).map((ticker) => ({
    id: ticker.id,
    name: ticker.name,
    href: withRange(
      tickerDashboardPath(portfolioId, fundId, ticker.name),
      range,
    ),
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
  const analysisAsOf = localCalendarDay(new Date());
  const status = !versionsPage.isFilled
    ? "Loading fund…"
    : !fundName
      ? "This fund is not in the portfolio."
      : null;

  return (
    <HoldingPage
      crumbs={[{ to: withRange("/app", range), label: "Portfolios" }]}
      portfolioName={portfolio?.name}
      status={status}
      title={fundName ?? ""}
      summary={
        <HoldingSummary
          value={positions}
          basis={fundCostBasis(versions, fundId)}
          filled={interestEndpoint.isFilled}
          success={interestEndpoint.isFilled && interestEndpoint.success}
          rate={rate}
          held="Shares in this fund"
          lifetimeBand
          activity={activity}
          activityError={
            activityEndpoint.isFilled && !activityEndpoint.success
              ? "Fund activity is unavailable."
              : null
          }
        />
      }
      brokerageActivity={
        <RecentActivityPanel
          portfolioId={portfolioId}
          asOf={analysisAsOf}
          fund={fundId}
        />
      }
      charts={
        <ScopeCharts
          versions={versions}
          loading={!versionsPage.isFilled}
          fundId={fundId}
          fundName={fundName ?? null}
          links={tickerLinks}
          today={today}
          range={range}
          rangeHref={rangeHref}
        />
      }
    />
  );
};
