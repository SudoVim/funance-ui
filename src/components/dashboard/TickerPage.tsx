import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import {
  AllocationHistory,
  Portfolio,
  PortfolioVersion,
} from "features/week/types";
import { pageResults } from "components/week/format";
import { VersionActivityPanel } from "components/version/VersionActivityPanel";
import { allocationConfidencePath } from "components/version/paths";
import { activePortfolioVersionId } from "components/version/versionActivityView";
import { fundDashboardPath, withRange } from "./paths";
import { useHoldingRange } from "./range";
import {
  BrokerageHeldFigure,
  Crumb,
  HoldingPage,
  HoldingSummary,
  ScopeCharts,
} from "./scope";
import {
  fundChoices,
  portfolioValuePoints,
  tickerChoices,
  tickerCostBasis,
  tickerNestedBrokerageHeld,
  tickerPositionValue,
} from "./valueHistory";

const PAGE = { page: 1 };

export const TickerPage: React.FC = () => {
  const { portfolioId = "", fundId = "", symbol = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId }),
  );
  const interestEndpoint = useSelector(
    selectors.week.tickerInterest(portfolioId, fundId, symbol),
  );
  const activityEndpoint = useSelector(
    selectors.week.tickerActivity(portfolioId, fundId, symbol),
  );
  const confidenceHistoryPage = useSelector(
    selectors.week.allocationHistory({
      ...PAGE,
      fund: fundId,
      ticker: symbol,
    }),
  );
  const brokerageHeldEndpoint = useSelector(
    selectors.week.tickerBrokerageHeld(portfolioId, fundId, symbol),
  );

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
    dispatch(
      actions.week.tickerInterest.request({ portfolioId, fundId, symbol }),
    );
    dispatch(
      actions.week.tickerActivity.request({ portfolioId, fundId, symbol }),
    );
    dispatch(
      actions.week.allocationHistory.list.fetchPage({
        ...PAGE,
        fund: fundId,
        ticker: symbol,
      }),
    );
  }, [dispatch, portfolioId, fundId, symbol]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);

  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolioId,
  );
  const nestedBrokerageHeld = tickerNestedBrokerageHeld(
    versions,
    fundId,
    symbol,
  );

  useEffect(() => {
    if (!portfolio || !versionsPage.isFilled) {
      return;
    }
    if (nestedBrokerageHeld !== undefined) {
      return;
    }
    dispatch(
      actions.week.tickerBrokerageHeld.request({
        portfolioId,
        fundId,
        symbol,
        holdingAccountIds: portfolio.holding_accounts,
      }),
    );
  }, [
    dispatch,
    portfolioId,
    fundId,
    symbol,
    portfolio,
    versionsPage.isFilled,
    nestedBrokerageHeld,
  ]);
  const today = dayjs().format("YYYY-MM-DD");
  const history = portfolioValuePoints(versions, "all", today);
  const fundName = fundChoices(history).find(
    (fund) => fund.id === fundId,
  )?.name;
  const known = tickerChoices(history, fundId).some(
    (ticker) => ticker.name === symbol,
  );
  const rate =
    interestEndpoint.isFilled && interestEndpoint.success
      ? interestEndpoint.data.available_interest
      : null;
  const activity =
    activityEndpoint.isFilled && activityEndpoint.success
      ? activityEndpoint.data
      : null;
  const positions = tickerPositionValue(versions, fundId, symbol);
  const activityVersionId = activePortfolioVersionId(versions);
  const useNestedBrokerageHeld =
    versionsPage.isFilled && nestedBrokerageHeld !== undefined;
  const brokerageHeldTotal = useNestedBrokerageHeld
    ? nestedBrokerageHeld
    : brokerageHeldEndpoint.isFilled &&
        brokerageHeldEndpoint.success &&
        brokerageHeldEndpoint.data
      ? brokerageHeldEndpoint.data.quantity
      : "";
  const activeConfidence = pageResults<AllocationHistory>(
    confidenceHistoryPage,
  ).find((row) => row.version_active && row.portfolio_version);
  const { range, rangeHref } = useHoldingRange();
  const crumbs: Crumb[] = [
    { to: withRange("/app", range), label: "Portfolios" },
  ];
  if (fundName) {
    crumbs.push({
      to: withRange(fundDashboardPath(portfolioId, fundId), range),
      label: fundName,
    });
  }
  const status = !versionsPage.isFilled
    ? "Loading ticker…"
    : !fundName
      ? "This fund is not in the portfolio."
      : !known
        ? "This ticker is not in the fund."
        : null;

  return (
    <HoldingPage
      crumbs={crumbs}
      portfolioName={portfolio?.name}
      status={status}
      title={symbol}
      summary={
        <>
          <HoldingSummary
            value={positions}
            basis={tickerCostBasis(versions, fundId, symbol)}
            filled={interestEndpoint.isFilled}
            success={interestEndpoint.isFilled && interestEndpoint.success}
            rate={rate}
            held="Shares of this ticker"
            brokerageHeld={
              <BrokerageHeldFigure
                filled={
                  useNestedBrokerageHeld || brokerageHeldEndpoint.isFilled
                }
                success={
                  useNestedBrokerageHeld ||
                  (brokerageHeldEndpoint.isFilled &&
                    brokerageHeldEndpoint.success)
                }
                quantity={brokerageHeldTotal}
              />
            }
            activity={activity}
            activityError={
              activityEndpoint.isFilled && !activityEndpoint.success
                ? "Ticker activity is unavailable."
                : null
            }
          />
          {activeConfidence?.portfolio_version && (
            <Typography
              component={RouterLink}
              to={allocationConfidencePath(
                portfolioId,
                activeConfidence.portfolio_version,
                activeConfidence.version,
                symbol,
              )}
              variant="body2"
            >
              Confidence
            </Typography>
          )}
        </>
      }
      brokerageActivity={
        activityVersionId ? (
          <VersionActivityPanel
            versionId={activityVersionId}
            fund={fundId}
            ticker={symbol}
          />
        ) : null
      }
      charts={
        <ScopeCharts
          versions={versions}
          loading={!versionsPage.isFilled}
          fundId={fundId}
          fundName={symbol}
          tickerSymbol={symbol}
          allocation={false}
          today={today}
          range={range}
          rangeHref={rangeHref}
        />
      }
    />
  );
};
