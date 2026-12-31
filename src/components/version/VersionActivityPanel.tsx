import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { VersionActivity } from "features/week/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import {
  filterActivityByTicker,
  formatActivityWindow,
  tickerActivityHasRows,
} from "./versionActivityView";
import { VersionActivitySections } from "./versionActivitySections";

export type FundFilterOption = {
  fundId: string;
  fundName: string;
};

export type Props = {
  versionId: string;
  funds?: FundFilterOption[];
  fund?: string;
  ticker?: string;
};

export function VersionActivityPanel({
  versionId,
  funds = [],
  fund,
  ticker,
}: Props) {
  const dispatch = useDispatch();
  const lockedFund = fund || undefined;
  const [open, setOpen] = useState(false);
  const [fundFilter, setFundFilter] = useState(lockedFund ?? "");
  const fundParam = lockedFund || fundFilter || undefined;
  const tickerParam = ticker || undefined;
  const showFundFilter = !lockedFund && funds.length > 0;
  const endpoint = useSelector(
    selectors.week.versionActivity(versionId, fundParam, tickerParam),
  );

  const previousVersionId = useRef(versionId);

  useEffect(() => {
    if (previousVersionId.current === versionId) {
      return;
    }
    previousVersionId.current = versionId;
    if (!lockedFund) {
      setFundFilter("");
    }
  }, [versionId, lockedFund]);

  useEffect(() => {
    if (!open) {
      return;
    }
    dispatch(
      actions.week.versionActivity.request({
        versionId,
        fund: fundParam,
        ticker: tickerParam,
      }),
    );
  }, [dispatch, open, versionId, fundParam, tickerParam]);

  const activity: VersionActivity | null =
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

  const sortedFunds = useMemo(
    () => [...funds].sort((a, b) => a.fundName.localeCompare(b.fundName)),
    [funds],
  );

  return (
    <Card variant="outlined" data-version-activity-panel="">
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
            <TermLabel hint={terms.versionActivity.hint}>
              {terms.versionActivity.label}
            </TermLabel>
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              gap: 2,
              alignItems: { sm: "center" },
              mb: 2,
            }}
          >
            {showFundFilter && (
              <FormControl size="small" sx={{ minWidth: { sm: 220 } }}>
                <InputLabel id="version-activity-fund-label">Fund</InputLabel>
                <Select
                  labelId="version-activity-fund-label"
                  label="Fund"
                  value={fundFilter}
                  onChange={(event) => setFundFilter(event.target.value)}
                >
                  <MenuItem value="">All funds</MenuItem>
                  {sortedFunds.map((option) => (
                    <MenuItem key={option.fundId} value={option.fundId}>
                      {option.fundName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            {activity && (
              <Typography variant="body2" color="text.secondary">
                <TermLabel hint={terms.versionActivityWindow.hint}>
                  {terms.versionActivityWindow.label}
                </TermLabel>
                :{" "}
                {formatActivityWindow(
                  activity.window_start,
                  activity.window_end,
                  activity.active,
                )}
              </Typography>
            )}
          </Box>
          {open && !endpoint.isFilled && (
            <Typography variant="body2" color="text.secondary">
              Loading activity…
            </Typography>
          )}
          {open && endpoint.isFilled && !endpoint.success && (
            <Typography variant="body2" color="error">
              Could not load brokerage activity for this version.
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
                No activity in this window
              </Typography>
            )}
        </AccordionDetails>
      </Accordion>
    </Card>
  );
}
