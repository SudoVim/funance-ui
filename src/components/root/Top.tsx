import React from "react";
import { Outlet } from "react-router";
import { Box, Paper } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import HeaderBar from "./HeaderBar";
import { useScrollToTop } from "./useScrollToTop";

export type Props = {};

const PAGE_MAX_WIDTH = 1200;

export const Top: React.FC<Props> = () => {
  useScrollToTop();
  const theme = useTheme();
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minHeight: "100vh",
        background: theme.palette.grey[200],
      }}
    >
      <HeaderBar />
      <Box
        component="main"
        sx={{
          flex: 1,
          width: "100%",
          boxSizing: "border-box",
          display: "flex",
          justifyContent: "center",
          px: { xs: 1, sm: 2, md: 4 },
          py: { xs: 2, md: 4 },
        }}
      >
        <Paper
          elevation={3}
          sx={{
            width: "100%",
            maxWidth: PAGE_MAX_WIDTH,
            alignSelf: "flex-start",
            boxSizing: "border-box",
            px: { xs: 1, sm: 2, md: 3 },
            py: { xs: 2, md: 3 },
            borderRadius: 2,
            border: `1px solid ${theme.palette.divider}`,
            background: theme.palette.background.paper,
            overflowX: "auto",
          }}
        >
          <Outlet />
        </Paper>
      </Box>
    </Box>
  );
};
