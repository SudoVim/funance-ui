import React, { ReactNode } from "react";
import { Box, Tooltip } from "@mui/material";

export const TermLabel: React.FC<{
  hint: string;
  children: ReactNode;
}> = ({ hint, children }) => (
  <Tooltip title={hint} arrow enterTouchDelay={0} leaveTouchDelay={5000}>
    <Box
      component="span"
      tabIndex={0}
      sx={{
        borderBottom: "1px dotted",
        borderColor: "text.secondary",
        cursor: "help",
        "&:focus-visible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: 2,
        },
      }}
    >
      {children}
    </Box>
  </Tooltip>
);
