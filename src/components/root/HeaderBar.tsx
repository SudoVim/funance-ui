import React from "react";
import { useSelector } from "react-redux";
import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Link as RouterLink } from "react-router";
import { selectors } from "features";
import { LoginButton } from "./LoginButton";
import { LogoutButton } from "./LogoutButton";

export function HeaderBar() {
  const theme = useTheme();
  const hasAuth = useSelector(selectors.api.hasAuth);
  return (
    <Box
      component="header"
      sx={{
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 56,
        px: 3,
        position: "sticky",
        top: 0,
        zIndex: theme.zIndex.appBar,
        background: theme.palette.primary.main,
      }}
    >
      <Box
        component={RouterLink}
        to="/app"
        sx={{
          fontSize: "large",
          fontWeight: "bold",
          color: theme.palette.text.primary,
          textDecoration: "none",
        }}
      >
        Funance
      </Box>
      <Box>{hasAuth ? <LogoutButton /> : <LoginButton />}</Box>
    </Box>
  );
}

export default HeaderBar;
