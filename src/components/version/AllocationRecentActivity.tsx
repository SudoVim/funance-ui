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
import { TickerVersionActivity } from "./versionActivityView";
import { VersionActivitySections } from "./versionActivitySections";

export type Props = {
  activity: TickerVersionActivity;
};

export function AllocationRecentActivity({ activity }: Props) {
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
