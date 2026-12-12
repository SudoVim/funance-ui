import React from "react";
import { Box } from "@mui/material";

export function FigureRow({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>{children}</Box>
  );
}
