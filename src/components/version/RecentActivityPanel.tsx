import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { RecentActivity } from "features/week/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import {
  filterActivityByTicker,
  formatRecentActivityWindow,
  tickerActivityHasRows,
} from "./versionActivityView";
import { VersionActivitySections } from "./versionActivitySections";

export type Props = {
  portfolioId: string;
  asOf: string;
  fund?: string;
  ticker?: string;
};

export function RecentActivityPanel({
  portfolioId,
  asOf,
  fund,
  ticker,
}: Props) {
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);
  const fundParam = fund || undefined;
  const tickerParam = ticker || undefined;
  const endpoint = useSelector(
    selectors.week.recentActivity(portfolioId, asOf, fundParam, tickerParam),
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    dispatch(
      actions.week.recentActivity.request({
        portfolioId,
        as_of: asOf,
        fund: fundParam,
        ticker: tickerParam,
      }),
    );
  }, [dispatch, open, portfolioId, asOf, fundParam, tickerParam]);

  const activity: RecentActivity | null =
    endpoint.isFilled && endpoint.success && endpoint.data
      ? endpoint.data
      : null;

  const scoped = useMemo(() => {
    if (!activity) {
      return null;
    }
    if (!tickerParam) {
      return {
        actions: activity.actions,
        sales: activity.sales,
        generations: activity.generations,
      };
    }
    return filterActivityByTicker(activity, tickerParam);
  }, [activity, tickerParam]);

  return (
    <Card variant="outlined" data-recent-activity-panel="">
      <Accordion
        expanded={open}
        onChange={(_event, expanded) => setOpen(expanded)}
        disableGutters
        elevation={0}
        sx={{
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<span aria-hidden>▾</span>}
          sx={{ minHeight: 44, "& .MuiAccordionSummary-content": { my: 0.5 } }}
        >
          <Typography variant="h6" component="div">
            <TermLabel hint={terms.recentBrokerageActivity.hint}>
              {terms.recentBrokerageActivity.label}
            </TermLabel>
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          {activity && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              <TermLabel hint={terms.recentActivityWindow.hint}>
                {terms.recentActivityWindow.label}
              </TermLabel>
              :{" "}
              {formatRecentActivityWindow(
                activity.window_start,
                activity.window_end,
                activity.trade_window_days,
              )}
            </Typography>
          )}
          {open && !endpoint.isFilled && (
            <Typography variant="body2" color="text.secondary">
              Loading activity…
            </Typography>
          )}
          {open && endpoint.isFilled && !endpoint.success && (
            <Typography variant="body2" color="error">
              Could not load brokerage activity for the last 30 days.
            </Typography>
          )}
          {scoped && tickerActivityHasRows(scoped) && (
            <VersionActivitySections
              compact={Boolean(tickerParam)}
              actions={scoped.actions}
              sales={scoped.sales}
              generations={scoped.generations}
            />
          )}
          {open &&
            endpoint.isFilled &&
            endpoint.success &&
            scoped &&
            !tickerActivityHasRows(scoped) && (
              <Typography variant="body2" color="text.secondary">
                No activity in the last 30 days
              </Typography>
            )}
        </AccordionDetails>
      </Accordion>
    </Card>
  );
}
