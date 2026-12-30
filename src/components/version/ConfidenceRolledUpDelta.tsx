import React from "react";
import { Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import {
  confidenceDeltaTone,
  formatRolledUpConfidenceDelta,
} from "./confidenceDelta";

type Props = {
  change: number | null;
  marker?: string;
};

/**
 * Compact label for rolled-up confidence change versus the parent portfolio version.
 */
export function ConfidenceRolledUpDelta({ change, marker }: Props) {
  const theme = useTheme();
  const tone = confidenceDeltaTone(change);
  const ink =
    tone === "up"
      ? theme.palette.primary
      : tone === "down"
        ? theme.palette.secondary
        : null;
  const label = terms.confidenceRolledUpDeltaVsPrevious;
  return (
    <Typography
      component="span"
      variant="body2"
      data-confidence-rolled-delta={marker}
      sx={{
        fontWeight: 600,
        color: ink ? ink.dark : "text.secondary",
        whiteSpace: "nowrap",
      }}
    >
      <TermLabel hint={label.hint}>
        {formatRolledUpConfidenceDelta(change)}
      </TermLabel>
    </Typography>
  );
}
