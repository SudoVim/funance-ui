import React from "react";
import { Box, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { Tone } from "components/dashboard/Figure";
import { formatVersionSummary } from "./versionView";

export type Props = {
  text: string | null | undefined;
  tone: Tone;
};

export const VersionSummary: React.FC<Props> = ({ text, tone }) => {
  const theme = useTheme();
  const ink =
    tone === "up"
      ? theme.palette.primary
      : tone === "down"
        ? theme.palette.secondary
        : null;
  const blocks = formatVersionSummary(text);
  return (
    <Box
      data-version-summary=""
      data-tone={tone}
      sx={{
        px: 1.5,
        py: 1.25,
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
          mb: 0.75,
        }}
      >
        <TermLabel hint={terms.versionSummary.hint}>
          {terms.versionSummary.label}
        </TermLabel>
      </Typography>
      {blocks.map((block, index) =>
        block.kind === "paragraph" ? (
          <Typography
            key={`p-${index}`}
            variant="body2"
            sx={{
              whiteSpace: "pre-wrap",
              mb: index === blocks.length - 1 ? 0 : 0.75,
            }}
          >
            {block.text}
          </Typography>
        ) : (
          <Box
            key={`s-${index}`}
            sx={{ mb: index === blocks.length - 1 ? 0 : 1 }}
          >
            <Typography
              variant="subtitle2"
              sx={{ color: ink ? ink.dark : "text.primary" }}
            >
              {block.title}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.25 }}>
              {block.items.map((item) => (
                <Typography
                  key={item}
                  component="li"
                  variant="body2"
                  sx={{ mb: 0.25 }}
                >
                  {item}
                </Typography>
              ))}
            </Box>
          </Box>
        ),
      )}
    </Box>
  );
};
