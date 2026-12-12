import React, { useState } from "react";
import { Link as RouterLink } from "react-router";
import { Box, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import dayjs from "dayjs";
import { PortfolioVersion } from "features/week/types";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { percent } from "components/week/format";
import { currentMix, fundSeries, portfolioValuePoints } from "./valueHistory";
import { layerColor } from "./palette";
import { FundLink } from "./paths";

export type Props = {
  versions: PortfolioVersion[];
  today?: string;
  fundLinks?: FundLink[];
  fundId?: string | null;
};

export const AllocationBar: React.FC<Props> = ({
  versions,
  today = dayjs().format("YYYY-MM-DD"),
  fundLinks = [],
  fundId = null,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const history = portfolioValuePoints(versions, "all", today);
  const slices = currentMix(fundId ? fundSeries(history, fundId) : history);
  if (slices.length === 0) {
    return null;
  }
  const pointed = (id: string) => ({
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(null),
  });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        <TermLabel hint={terms.allocation.hint}>
          {terms.allocation.label}
        </TermLabel>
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
            opacity: hovered == null || hovered === slice.id ? 1 : 0.35,
          };
          if (!href) {
            return (
              <Box
                key={slice.id}
                data-mix={slice.id}
                sx={sx}
                {...pointed(slice.id)}
              />
            );
          }
          return (
            <Box
              key={slice.id}
              component={RouterLink}
              to={href}
              aria-label={slice.name}
              data-mix={slice.id}
              sx={sx}
              {...pointed(slice.id)}
            />
          );
        })}
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {slices.map((slice) => {
          const href = fundLinks.find((fund) => fund.id === slice.id)?.href;
          const color = layerColor(slice.id, slice.index);
          const sx = {
            display: "flex",
            alignItems: "center",
            columnGap: 0.75,
            px: 1,
            py: 0.25,
            borderRadius: 10,
            bgcolor: alpha(color, hovered === slice.id ? 0.32 : 0.12),
            outline:
              hovered === slice.id
                ? `2px solid ${color}`
                : "2px solid transparent",
            opacity: hovered == null || hovered === slice.id ? 1 : 0.35,
            textDecoration: "none",
            color: "inherit",
          };
          const label = (
            <>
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
            </>
          );
          if (!href) {
            return (
              <Box
                key={slice.id}
                data-mix-label={slice.id}
                data-selected={hovered === slice.id}
                sx={sx}
                {...pointed(slice.id)}
              >
                {label}
              </Box>
            );
          }
          return (
            <Box
              key={slice.id}
              component={RouterLink}
              to={href}
              data-mix-label={slice.id}
              data-selected={hovered === slice.id}
              sx={sx}
              {...pointed(slice.id)}
            >
              {label}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
