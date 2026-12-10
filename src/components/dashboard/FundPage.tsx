import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Box, Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import { Portfolio, PortfolioVersion } from "features/week/types";
import { pageResults, percent } from "components/week/format";
import { Figure } from "./Figure";
import { ValueChart } from "./ValueChart";
import { fundChoices, portfolioValuePoints } from "./valueHistory";

const PAGE = { page: 1 };

export const FundPage: React.FC = () => {
  const { portfolioId = "", fundId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionsPage = useSelector(
    selectors.week.versions({ ...PAGE, portfolio: portfolioId }),
  );
  const interestEndpoint = useSelector(selectors.week.interest(portfolioId));

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(
      actions.week.versions.list.fetchPage({
        ...PAGE,
        portfolio: portfolioId,
      }),
    );
    dispatch(actions.week.interest.request({ id: portfolioId }));
  }, [dispatch, portfolioId]);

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
  const known = fundChoices(portfolioValuePoints(versions, "all", today));
  const fromInterest = interest?.funds.find((fund) => fund.id === fundId);
  const fundName =
    known.find((fund) => fund.id === fundId)?.name ?? fromInterest?.name;
  const rate = fromInterest?.available_interest ?? null;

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
          {interestEndpoint.isFilled && interestEndpoint.success && (
            <Figure
              marker="interest"
              label="Available interest"
              value={rate == null ? "—" : percent(rate)}
              detail={rate == null ? "No open lots" : "Open lots in this fund"}
            />
          )}
          {interestEndpoint.isFilled && !interestEndpoint.success && (
            <Typography variant="caption">
              Available interest is unavailable.
            </Typography>
          )}
          <ValueChart
            versions={versions}
            loading={!versionsPage.isFilled}
            fundId={fundId}
            fundName={fundName}
          />
        </>
      )}
    </Box>
  );
};
