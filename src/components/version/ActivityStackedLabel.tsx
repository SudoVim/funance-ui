import React from "react";
import { Box } from "@mui/material";

export function ActivityStackedLabel({
  label,
  color,
}: {
  label: string;
  color?: string;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: { sm: "none" },
        fontWeight: 600,
        ...(color ? { color } : {}),
      }}
    >
      {label}:{" "}
    </Box>
  );
}
