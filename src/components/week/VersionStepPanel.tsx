import React, { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router";
import { PortfolioVersion } from "features/week/types";
import { shoppingListPath } from "components/shopping/paths";
import { portfolioVersionPath } from "components/version/paths";
import {
  calendarDay,
  versionCommitted,
  versionPlanningEditable,
} from "components/version/versionView";
import { tapTargetSx } from "components/utils/tapTarget";

const rowSx = {
  display: "flex",
  columnGap: 1,
  rowGap: 1,
  flexWrap: "wrap",
  alignItems: "center",
} as const;

const versionSelectSx = {
  minWidth: 0,
  width: { xs: "100%", sm: 280 },
  maxWidth: "100%",
} as const;

type VersionStepPanelProps = {
  portfolioId: string;
  activeVersion: PortfolioVersion | undefined;
  versions: PortfolioVersion[];
  selectedVersionId: string;
  onSelectedVersionIdChange: (id: string) => void;
  rolloverDisabled: boolean;
  onRollover: () => void;
  onLockVersion: () => void;
  locking: boolean;
  lockError: string | null;
};

export const VersionStepPanel: React.FC<VersionStepPanelProps> = ({
  portfolioId,
  activeVersion,
  versions,
  selectedVersionId,
  onSelectedVersionIdChange,
  rolloverDisabled,
  onRollover,
  onLockVersion,
  locking,
  lockError,
}) => {
  const [confirmRollover, setConfirmRollover] = useState(false);

  const planningOpen =
    activeVersion != null && versionPlanningEditable(activeVersion);
  const locked =
    activeVersion != null &&
    activeVersion.active &&
    versionCommitted(activeVersion);
  const committedDay = locked ? calendarDay(activeVersion.committed_at) : null;
  const activeVersionId = activeVersion?.id ?? "";

  const requestRollover = () => {
    if (locked) {
      setConfirmRollover(true);
      return;
    }
    onRollover();
  };

  const confirmAndRollover = () => {
    setConfirmRollover(false);
    onRollover();
  };

  const rolloverLabel = locked
    ? "Start next portfolio version"
    : "Create new version";

  return (
    <>
      <Typography variant="h6">Portfolio version</Typography>
      {activeVersion && planningOpen && (
        <Typography variant="body2" color="text.secondary">
          <strong>Planning open.</strong> Edits, apply, confidence saves, and
          shopping checks are allowed on the active version.
        </Typography>
      )}
      {activeVersion && locked && (
        <Typography variant="body2" color="text.secondary">
          <strong>Plan locked</strong>
          {committedDay ? ` (${committedDay})` : ""}. Use Accounts and
          Performance for brokerage updates and charts. Version and shopping
          links open the frozen plan; shopping checks stay read-only until you
          start the next version.
        </Typography>
      )}
      {!planningOpen && !locked && activeVersion && (
        <Typography variant="body2" color="text.secondary">
          The selected portfolio has no open active version for planning.
        </Typography>
      )}
      <Box sx={rowSx}>
        <Button
          variant="contained"
          disabled={rolloverDisabled}
          onClick={requestRollover}
          sx={{ minHeight: { xs: 44, sm: 36 } }}
        >
          {rolloverLabel}
        </Button>
        <TextField
          select
          label="Version"
          size="small"
          value={selectedVersionId}
          onChange={(event) => onSelectedVersionIdChange(event.target.value)}
          sx={versionSelectSx}
        >
          {versions.map((version) => (
            <MenuItem key={version.id} value={version.id}>
              {version.active ? "Active" : "Previous"}{" "}
              {version.started_at ?? version.id}
            </MenuItem>
          ))}
        </TextField>
        {selectedVersionId && (
          <Box
            component={RouterLink}
            to={portfolioVersionPath(portfolioId, selectedVersionId)}
            sx={tapTargetSx}
          >
            Open version
          </Box>
        )}
        {activeVersion?.active && (
          <Box
            component={RouterLink}
            to={shoppingListPath(portfolioId)}
            sx={tapTargetSx}
          >
            Shopping list
          </Box>
        )}
        {planningOpen && activeVersionId && (
          <Button
            variant="outlined"
            disabled={locking}
            onClick={onLockVersion}
            sx={{ minHeight: { xs: 44, sm: 36 } }}
          >
            Lock version
          </Button>
        )}
      </Box>
      {planningOpen && (
        <Typography variant="body2" color="text.secondary">
          Create new version closes the current version and snapshots each fund
          into the next plan.
        </Typography>
      )}
      {lockError && (
        <Typography variant="body2" color="error">
          {lockError}
        </Typography>
      )}
      <Dialog
        open={confirmRollover}
        onClose={() => setConfirmRollover(false)}
        aria-labelledby="week-rollover-dialog-title"
      >
        <DialogTitle id="week-rollover-dialog-title">
          Start next portfolio version?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            This closes the locked version&apos;s window and opens a new active
            version. Planning edits and shopping checks become editable again.
            The app cannot unlock the previous plan; only Django admin can clear
            a lock in an emergency.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmRollover(false)}>Cancel</Button>
          <Button variant="contained" onClick={confirmAndRollover} autoFocus>
            Start next version
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
