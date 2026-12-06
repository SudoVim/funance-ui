import React from "react";
import { Box } from "@mui/material";
import { RouterProvider } from "react-router";
import { router } from "./router";

export function Root() {
  return (
    <Box sx={{ width: "100%", minHeight: "100vh" }}>
      <RouterProvider router={router} />
    </Box>
  );
}

export default Root;
