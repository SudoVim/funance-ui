import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Divider, Typography } from "@mui/material";
import dayjs from "dayjs";
import { actions, selectors } from "features";
import { Portfolio, PortfolioVersion } from "features/week/types";
import { PerformanceChart } from "components/week/PerformanceChart";
import { money, pageResults, percent } from "components/week/format";
import { performanceResult, weekHighlights } from "./summary";
import { AllocationBar } from "./AllocationBar";
import { Figure } from "./Figure";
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

  const weeks = pageResults(weeksPage).filter(
    (week) => week.portfolio === portfolio.id,
  );
  const result = performanceResult(weeks);
  const highlights = weekHighlights(weeks);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      <Divider />
      <Typography variant="h6">{portfolio.name}</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Figure label="Cash" value={money(portfolio.available_cash)} />
        <Figure label="Positions" value={money(portfolio.position_value)} />
        <Figure label="Total" value={money(portfolio.total_value)} tone="up" />
        {result && (
          <Figure
            marker="weeks"
            tone={result.direction}
            label="Weekly profit"
            value={`${result.direction === "up" ? "Up" : result.direction === "down" ? "Down" : "Flat"} ${money(result.amount)}`}
            detail={`across ${result.count === 1 ? "1 week" : `${result.count} weeks`}`}
          />
        )}
      </Box>
      <AllocationBar versions={versions} />
      <ValueChart versions={versions} loading={!versionsPage.isFilled} />
      {highlights && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {highlights.best && (
            <Figure
              marker="best"
              tone="up"
              label="Best week"
              value={money(highlights.best.profit)}
              detail={dayjs(highlights.best.date).format("MMM D, YY")}
            />
          )}
          {highlights.worst && (
            <Figure
              marker="worst"
              tone={highlights.worst.profit < 0 ? "down" : "flat"}
              label="Worst week"
              value={money(highlights.worst.profit)}
              detail={dayjs(highlights.worst.date).format("MMM D, YY")}
            />
          )}
          {highlights.yieldRate != null && (
            <Figure
              marker="yield"
              label="Latest yield"
              value={percent(highlights.yieldRate)}
            />
          )}
        </Box>
      )}
      <PerformanceChart weeks={weeks} loading={!weeksPage.isFilled} />
    </Box>
  );
};
