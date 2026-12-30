import React from "react";
import { Typography } from "@mui/material";
import { TermLabel } from "components/TermLabel";
import type { TradeWindowBadgeModel } from "./tradeWindowWarning";

type Props = {
  badge: TradeWindowBadgeModel;
};

/**
 * Compact informational badge for a recent buy or sell inside the trade window.
 */
export function TradeWindowBadge({ badge }: Props) {
  return (
    <TermLabel hint={badge.hint}>
      <Typography
        component="span"
        variant="caption"
        data-trade-window-badge=""
        sx={{
          display: "inline-flex",
          alignItems: "center",
          px: 0.75,
          py: 0.125,
          borderRadius: 999,
          border: 1,
          borderColor: "info.main",
          color: "info.dark",
          fontWeight: 600,
          letterSpacing: 0.2,
          lineHeight: 1.4,
          whiteSpace: "nowrap",
        }}
      >
        {badge.label}
      </Typography>
    </TermLabel>
  );
}
