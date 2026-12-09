import React from "react";
import { Link as RouterLink } from "react-router";
import { Box, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import dayjs from "dayjs";
import { PortfolioVersion } from "features/week/types";
import { percent } from "components/week/format";
import { currentMix, portfolioValuePoints } from "./valueHistory";
import { layerColor } from "./palette";
import { FundLink } from "./paths";

export type Props = {
  versions: PortfolioVersion[];
  today?: string;
  fundLinks?: FundLink[];
};

export const AllocationBar: React.FC<Props> = ({
  versions,
  today = dayjs().format("YYYY-MM-DD"),
  fundLinks = [],
}) => {
  const slices = currentMix(portfolioValuePoints(versions, "all", today));
  if (slices.length === 0) {
    return null;
  }
  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        Current mix
      </Typography>
      <Box
        sx={{
          display: "flex",
          height: 18,
          gap: 0.5,
        }}
      >
        {slices.map((slice) => {
          const href = fundLinks.find((fund) => fund.id === slice.id)?.href;
          const sx = {
            width: `${slice.share * 100}%`,
            height: "100%",
            bgcolor: layerColor(slice.id, slice.index),
            borderRadius: 1,
            display: "block",
            textDecoration: "none",
            color: "inherit",
          };
          if (!href) {
            return <Box key={slice.id} data-mix={slice.id} sx={sx} />;
          }
          return (
            <Box
              key={slice.id}
              component={RouterLink}
              to={href}
              aria-label={slice.name}
              data-mix={slice.id}
              sx={sx}
            />
          );
        })}
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {slices.map((slice) => {
          const color = layerColor(slice.id, slice.index);
          return (
            <Box
              key={slice.id}
              data-mix-label={slice.id}
              sx={{
                display: "flex",
                alignItems: "center",
                columnGap: 0.75,
                px: 1,
                py: 0.25,
                borderRadius: 10,
                bgcolor: alpha(color, 0.12),
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: color,
                }}
              />
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                {slice.name}
              </Typography>
              <Typography variant="caption">{percent(slice.share)}</Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
