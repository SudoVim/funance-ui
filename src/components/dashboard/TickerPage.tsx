import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Box, Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import { Portfolio, PortfolioVersion } from "features/week/types";
import { terms } from "components/terms";
import { money, pageResults, percent } from "components/week/format";
import { BasisFigures } from "./BasisFigures";
import { Figure } from "./Figure";
import { ActivityFigures } from "./FundPage";
import { fundDashboardPath } from "./paths";
import { ValueChart } from "./ValueChart";
import {
  fundChoices,
  portfolioValuePoints,
  tickerChoices,
  tickerCostBasis,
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
  }, [dispatch, portfolioId, fundId, symbol]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const versions = pageResults<PortfolioVersion>(versionsPage).filter(
    (version) => version.portfolio === portfolioId,
  );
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

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      <Box sx={{ display: "flex", columnGap: 2 }}>
        <RouterLink to="/app">Portfolios</RouterLink>
        {fundName && (
          <RouterLink to={fundDashboardPath(portfolioId, fundId)}>
            {fundName}
          </RouterLink>
        )}
      </Box>
      {portfolio && <Typography variant="h6">{portfolio.name}</Typography>}
      {!versionsPage.isFilled ? (
        <Typography>Loading ticker…</Typography>
      ) : !fundName ? (
        <Typography>This fund is not in the portfolio.</Typography>
      ) : !known ? (
        <Typography>This ticker is not in the fund.</Typography>
      ) : (
        <>
          <Typography variant="h5">{symbol}</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {positions != null && (
              <Figure
                {...terms.marketValue}
                marker="positions"
                value={money(positions)}
              />
            )}
            <BasisFigures
              value={positions}
              basis={tickerCostBasis(versions, fundId, symbol)}
            />
            {interestEndpoint.isFilled && interestEndpoint.success && (
              <Figure
                {...terms.annualizedReturn}
                marker="interest"
                value={rate == null ? "—" : percent(rate)}
                detail={
                  rate == null ? "No shares held" : "Shares of this ticker"
                }
              />
            )}
            {activity && <ActivityFigures activity={activity} />}
          </Box>
          {interestEndpoint.isFilled && !interestEndpoint.success && (
            <Typography variant="caption">
              {terms.annualizedReturn.label} is unavailable.
            </Typography>
          )}
          {activityEndpoint.isFilled && !activityEndpoint.success && (
            <Typography variant="caption">
              Ticker activity is unavailable.
            </Typography>
          )}
          <ValueChart
            versions={versions}
            loading={!versionsPage.isFilled}
            fundId={fundId}
            fundName={symbol}
            tickerSymbol={symbol}
          />
        </>
      )}
    </Box>
  );
};
