import React from "react";
import { Box, Typography } from "@mui/material";
import dayjs from "dayjs";
import { PortfolioVersion } from "features/week/types";
import { percent } from "components/week/format";
import { currentMix, portfolioValuePoints } from "./valueHistory";
import { layerColor } from "./palette";

export type Props = {
  versions: PortfolioVersion[];
  today?: string;
};

export const AllocationBar: React.FC<Props> = ({
  versions,
  today = dayjs().format("YYYY-MM-DD"),
}) => {
  const slices = currentMix(portfolioValuePoints(versions, "all", today));
  if (slices.length === 0) {
    return null;
  }
  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 0.5 }}>
      <Typography variant="body2">Current mix</Typography>
      <Box
        sx={{
          display: "flex",
          height: 14,
          borderRadius: 1,
          overflow: "hidden",
        }}
      >
        {slices.map((slice) => (
          <Box
            key={slice.id}
            data-mix={slice.id}
            sx={{
              width: `${slice.share * 100}%`,
              bgcolor: layerColor(slice.id, slice.index),
            }}
          />
        ))}
      </Box>
      <Typography variant="caption">
        {slices
          .map((slice) => `${slice.name} ${percent(slice.share)}`)
          .join(" · ")}
      </Typography>
    </Box>
  );
};
