import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { Allocation, FundVersion } from "features/week/types";
import { money } from "./format";

const ALLOCATION_ACTIONS = [
  "FLOAT",
  "HOLD",
  "SELL_REALLOCATE_SHARES",
  "SELL_REMOVE_SHARES",
  "BUY",
];

const FUND_ACTIONS = [
  "FLOAT",
  "HOLD",
  "ADD",
  "HOLD_AND_ADD",
  "REMOVE",
  "HOLD_AND_REMOVE",
];

export type Props = {
  fundVersion: FundVersion;
  onReload: () => void;
};

export const FundAdjustments: React.FC<Props> = ({ fundVersion, onReload }) => {
  const dispatch = useDispatch();
  const shareAction = useSelector(
    selectors.week.applyShareAction(fundVersion.id),
  );
  const versionActions = useSelector(
    selectors.week.applyVersionActions(fundVersion.id),
  );
  const savedFund = useSelector(
    selectors.week.updateFundVersion(fundVersion.id),
  );
  const [versionAction, setVersionAction] = useState(
    fundVersion.version_action ?? "HOLD",
  );
  const [modifyShares, setModifyShares] = useState(
    String(fundVersion.modify_shares),
  );

  useEffect(() => {
    setVersionAction(fundVersion.version_action ?? "HOLD");
    setModifyShares(String(fundVersion.modify_shares));
  }, [fundVersion]);

  useEffect(() => {
    if (
      (shareAction.isFilled && shareAction.success) ||
      (versionActions.isFilled && versionActions.success) ||
      (savedFund.isFilled && savedFund.success)
    ) {
      onReload();
    }
  }, [shareAction, versionActions, savedFund, onReload]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1 }}>
      <Typography variant="h6">{fundVersion.fund_name}</Typography>
      <Typography variant="body2">
        Portfolio shares {fundVersion.portfolio_shares}. Suggested change{" "}
        {fundVersion.suggested_portfolio_change ?? "—"} (
        {money(fundVersion.suggested_portfolio_change_value)}).
      </Typography>
      <Box sx={{ display: "flex", columnGap: 1, alignItems: "center" }}>
        <TextField
          select
          label="Fund action"
          size="small"
          value={versionAction}
          onChange={(event) => setVersionAction(event.target.value)}
        >
          {FUND_ACTIONS.map((action) => (
            <MenuItem key={action} value={action}>
              {action}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Modify shares"
          size="small"
          value={modifyShares}
          onChange={(event) => setModifyShares(event.target.value)}
        />
        <Button
          variant="contained"
          onClick={() =>
            dispatch(
              actions.week.updateFundVersion.request({
                id: fundVersion.id,
                version_action: versionAction,
                modify_shares: Number(modifyShares),
              }),
            )
          }
        >
          Save fund
        </Button>
        <Button
          variant="outlined"
          onClick={() =>
            dispatch(
              actions.week.applyShareAction.request({ id: fundVersion.id }),
            )
          }
        >
          Apply fund share action
        </Button>
        <Button
          variant="outlined"
          onClick={() =>
            dispatch(
              actions.week.applyVersionActions.request({ id: fundVersion.id }),
            )
          }
        >
          Apply position actions
        </Button>
      </Box>
      {fundVersion.allocations.map((allocation) => (
        <AllocationEditor
          key={allocation.id}
          allocation={allocation}
          onReload={onReload}
        />
      ))}
    </Box>
  );
};

const AllocationEditor: React.FC<{
  allocation: Allocation;
  onReload: () => void;
}> = ({ allocation, onReload }) => {
  const dispatch = useDispatch();
  const saved = useSelector(selectors.week.updateAllocation(allocation.id));
  const [weekly, setWeekly] = useState(String(allocation.weekly_confidence));
  const [monthly, setMonthly] = useState(String(allocation.monthly_confidence));
  const [quarterly, setQuarterly] = useState(
    String(allocation.quarterly_confidence),
  );
  const [versionAction, setVersionAction] = useState(allocation.version_action);
  const [modifyShares, setModifyShares] = useState(
    String(allocation.modify_shares),
  );

  useEffect(() => {
    setWeekly(String(allocation.weekly_confidence));
    setMonthly(String(allocation.monthly_confidence));
    setQuarterly(String(allocation.quarterly_confidence));
    setVersionAction(allocation.version_action);
    setModifyShares(String(allocation.modify_shares));
  }, [allocation]);

  useEffect(() => {
    if (saved.isFilled && saved.success) {
      onReload();
    }
  }, [saved, onReload]);

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
        gap: 1,
        alignItems: "center",
      }}
    >
      <Typography variant="body2">
        {allocation.ticker}
        <br />
        held {allocation.position_shares}, delta shares{" "}
        {allocation.budget_delta_shares ?? "—"}, suggested{" "}
        {money(allocation.suggested_change)}
      </Typography>
      <TextField
        label="Weekly"
        size="small"
        value={weekly}
        onChange={(event) => setWeekly(event.target.value)}
      />
      <TextField
        label="Monthly"
        size="small"
        value={monthly}
        onChange={(event) => setMonthly(event.target.value)}
      />
      <TextField
        label="Quarterly"
        size="small"
        value={quarterly}
        onChange={(event) => setQuarterly(event.target.value)}
      />
      <TextField
        select
        label="Action"
        size="small"
        value={versionAction}
        onChange={(event) => setVersionAction(event.target.value)}
      >
        {ALLOCATION_ACTIONS.map((action) => (
          <MenuItem key={action} value={action}>
            {action}
          </MenuItem>
        ))}
      </TextField>
      <Box sx={{ display: "flex", columnGap: 1 }}>
        <TextField
          label="Shares"
          size="small"
          value={modifyShares}
          onChange={(event) => setModifyShares(event.target.value)}
        />
        <Button
          variant="contained"
          onClick={() =>
            dispatch(
              actions.week.updateAllocation.request({
                id: allocation.id,
                weekly_confidence: Number(weekly),
                monthly_confidence: Number(monthly),
                quarterly_confidence: Number(quarterly),
                version_action: versionAction,
                modify_shares: Number(modifyShares),
              }),
            )
          }
        >
          Save
        </Button>
      </Box>
    </Box>
  );
};
