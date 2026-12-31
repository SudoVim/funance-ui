import React, { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from "@mui/material";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import {
  TickerVersionActivity,
  formatRecentActivityWindow,
} from "./versionActivityView";
import { VersionActivitySections } from "./versionActivitySections";

export type Props = {
  activity: TickerVersionActivity;
  window?: {
    window_start: string;
    window_end: string;
    trade_window_days: number;
  } | null;
};

export function AllocationRecentActivity({ activity, window = null }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ width: "100%", mt: 1 }}>
      <Accordion
        expanded={open}
        onChange={(_event, expanded) => setOpen(expanded)}
        disableGutters
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<span aria-hidden>▾</span>}
          sx={{ minHeight: 44, "& .MuiAccordionSummary-content": { my: 0.5 } }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            <TermLabel hint={terms.recentActivity.hint}>
              {terms.recentActivity.label}
            </TermLabel>
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          {window && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              <TermLabel hint={terms.recentActivityWindow.hint}>
                {terms.recentActivityWindow.label}
              </TermLabel>
              :{" "}
              {formatRecentActivityWindow(
                window.window_start,
                window.window_end,
                window.trade_window_days,
              )}
            </Typography>
          )}
          <VersionActivitySections
            compact
            actions={activity.actions}
            sales={activity.sales}
            generations={activity.generations}
          />
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
