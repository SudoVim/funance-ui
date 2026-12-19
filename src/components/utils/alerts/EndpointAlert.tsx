import React, { useState } from "react";
import { Endpoint } from "features/api/endpoint";
import { Alert, Snackbar, useMediaQuery, useTheme } from "@mui/material";
import { getError } from "features/api/request";

const HEADER_HEIGHT_PX = 56;

export type Props = {
  endpoint: Endpoint<unknown>;
  successMessage?: string;
  showSuccess?: boolean;
};

export const EndpointAlert: React.FC<Props> = ({
  endpoint,
  successMessage,
  showSuccess,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"), { noSsr: true });
  const message = endpoint.isFilled
    ? endpoint.success
      ? (successMessage ?? "Success!")
      : (getError(endpoint.errorData) ?? "An error occurred.")
    : undefined;
  const shouldShow = Boolean(
    endpoint.isFilled &&
    (!endpoint.success || showSuccess || successMessage) &&
    message !== undefined,
  );
  const responseKey = shouldShow
    ? `${endpoint.isFilled && endpoint.success ? "success" : "error"}:${message}`
    : "";
  const [open, setOpen] = useState(shouldShow);
  const [seenKey, setSeenKey] = useState(responseKey);
  const [seenFilled, setSeenFilled] = useState(endpoint.isFilled);

  if (responseKey !== seenKey || endpoint.isFilled !== seenFilled) {
    setSeenKey(responseKey);
    setSeenFilled(endpoint.isFilled);
    setOpen(shouldShow);
  }

  const handleClose = (
    _event?: React.SyntheticEvent | Event | null,
    reason?: string,
  ) => {
    if (reason === "clickaway") {
      return;
    }
    setOpen(false);
  };
  const severity = endpoint.isFilled && endpoint.success ? "success" : "error";
  return (
    <Snackbar
      open={open}
      autoHideDuration={6000}
      onClose={handleClose}
      anchorOrigin={
        isMobile
          ? { vertical: "bottom", horizontal: "center" }
          : { vertical: "top", horizontal: "center" }
      }
      sx={
        isMobile
          ? {
              bottom: {
                xs: "calc(16px + env(safe-area-inset-bottom, 0px))",
                sm: "calc(24px + env(safe-area-inset-bottom, 0px))",
              },
            }
          : {
              top: {
                xs: `${HEADER_HEIGHT_PX + 8}px`,
                sm: `${HEADER_HEIGHT_PX + 8}px`,
              },
            }
      }
    >
      <Alert severity={severity} onClose={handleClose} sx={{ width: "100%" }}>
        {message}
      </Alert>
    </Snackbar>
  );
};

export default EndpointAlert;
