import React from "react";
import { Link as RouterLink } from "react-router";
import { Box } from "@mui/material";

export type Crumb = {
  to: string;
  label: string;
};

export function PageCrumbs({ links }: { links: Crumb[] }) {
  return (
    <Box sx={{ display: "flex", columnGap: 2 }}>
      {links.map((link) => (
        <RouterLink key={link.to} to={link.to}>
          {link.label}
        </RouterLink>
      ))}
    </Box>
  );
}
