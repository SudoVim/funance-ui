import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Card,
  CardContent,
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
import { formatActivityWindow } from "./versionActivityView";
import { VersionActivitySections } from "./versionActivitySections";

export type FundFilterOption = {
  fundId: string;
  fundName: string;
};

export type Props = {
  versionId: string;
  funds: FundFilterOption[];
};

export function VersionActivityPanel({ versionId, funds }: Props) {
  const dispatch = useDispatch();
  const [fundFilter, setFundFilter] = useState("");
  const fundParam = fundFilter || undefined;
  const endpoint = useSelector(
    selectors.week.versionActivity(versionId, fundParam),
  );

  const previousVersionId = useRef(versionId);

  useEffect(() => {
    const versionChanged = previousVersionId.current !== versionId;
    previousVersionId.current = versionId;
    if (versionChanged) {
      setFundFilter("");
      dispatch(
        actions.week.versionActivity.request({
          versionId,
          fund: undefined,
        }),
      );
      return;
    }
    dispatch(
      actions.week.versionActivity.request({
        versionId,
        fund: fundParam,
      }),
    );
  }, [dispatch, versionId, fundParam]);

  const activity: VersionActivity | null =
    endpoint.isFilled && endpoint.success && endpoint.data
      ? endpoint.data
      : null;

  const sortedFunds = useMemo(
    () => [...funds].sort((a, b) => a.fundName.localeCompare(b.fundName)),
    [funds],
  );

  return (
    <Card variant="outlined" data-version-activity-panel="">
      <CardContent>
        <Typography variant="h6" component="div" sx={{ mb: 0.5 }}>
          <TermLabel hint={terms.versionActivity.hint}>
            {terms.versionActivity.label}
          </TermLabel>
        </Typography>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            gap: 2,
            alignItems: { sm: "center" },
            mb: 2,
          }}
        >
          <FormControl size="small" sx={{ minWidth: { sm: 220 } }}>
            <InputLabel id="version-activity-fund-label">Fund</InputLabel>
            <Select
              labelId="version-activity-fund-label"
              label="Fund"
              value={fundFilter}
              onChange={(event) => setFundFilter(event.target.value)}
            >
              <MenuItem value="">All funds</MenuItem>
              {sortedFunds.map((fund) => (
                <MenuItem key={fund.fundId} value={fund.fundId}>
                  {fund.fundName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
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
        {!endpoint.isFilled && (
          <Typography variant="body2" color="text.secondary">
            Loading activity…
          </Typography>
        )}
        {endpoint.isFilled && !endpoint.success && (
          <Typography variant="body2" color="error">
            Could not load brokerage activity for this version.
          </Typography>
        )}
        {activity && (
          <VersionActivitySections
            actions={activity.actions}
            sales={activity.sales}
            generations={activity.generations}
          />
        )}
      </CardContent>
    </Card>
  );
}
