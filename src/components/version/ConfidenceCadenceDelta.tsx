import React from "react";
import { Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { confidenceDeltaTone, formatConfidenceDelta } from "./confidenceDelta";

type Props = {
  change: number | null;
  marker?: string;
};

/**
 * Compact label for how one cadence's confidence integer changed versus the prior version.
 */
export function ConfidenceCadenceDelta({ change, marker }: Props) {
  const theme = useTheme();
  const tone = confidenceDeltaTone(change);
  const ink =
    tone === "up"
      ? theme.palette.primary
      : tone === "down"
        ? theme.palette.secondary
        : null;
  const label = terms.confidenceDeltaVsPrevious;
  return (
    <Typography
      component="span"
      variant="body2"
      data-confidence-delta={marker}
      sx={{
        fontWeight: 600,
        color: ink ? ink.dark : "text.secondary",
        whiteSpace: "nowrap",
      }}
    >
      <TermLabel hint={label.hint}>{formatConfidenceDelta(change)}</TermLabel>
    </Typography>
  );
}
