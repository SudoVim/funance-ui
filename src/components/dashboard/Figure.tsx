import React from "react";
import { Box, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { TermLabel } from "components/TermLabel";

export type Tone = "up" | "down" | "flat";

export type Props = {
  label: string;
  hint?: string;
  value: string;
  detail?: string;
  /** Shown inline after the main value (for example a confidence delta). */
  valueCompanion?: React.ReactNode;
  tone?: Tone;
  marker?: string;
};

export const Figure: React.FC<Props> = ({
  label,
  hint,
  value,
  detail,
  valueCompanion,
  tone = "flat",
  marker,
}) => {
  const theme = useTheme();
  const ink =
    tone === "up"
      ? theme.palette.primary
      : tone === "down"
        ? theme.palette.secondary
        : null;
  return (
    <Box
      data-figure={marker}
      sx={{
        flex: "1 1 150px",
        minWidth: 0,
        px: 1.5,
        py: 1,
        borderRadius: 2,
        bgcolor: ink ? alpha(ink.main, 0.1) : theme.palette.grey[100],
        border: 1,
        borderColor: ink ? alpha(ink.main, 0.35) : theme.palette.divider,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          display: "block",
          color: "text.secondary",
          letterSpacing: 0.4,
          textTransform: "uppercase",
        }}
      >
        {hint ? <TermLabel hint={hint}>{label}</TermLabel> : label}
      </Typography>
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          columnGap: 0.75,
          rowGap: 0.25,
          flexWrap: "wrap",
        }}
      >
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 700,
            lineHeight: 1.25,
            color: ink ? ink.dark : "text.primary",
          }}
        >
          {value}
        </Typography>
        {valueCompanion}
      </Box>
      {detail && (
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", whiteSpace: "pre-line" }}
        >
          {detail}
        </Typography>
      )}
    </Box>
  );
};
