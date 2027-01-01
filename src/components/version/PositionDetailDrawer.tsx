import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Button,
  CircularProgress,
  Drawer,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { ResolveHoldingAccountPositionRequest } from "features/holdings/endpoints";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { EndpointAlert } from "components/utils";
import { PositionLedgerPanel } from "components/accounts/positions/position-ledger-panel";

export type Props = {
  open: boolean;
  portfolioId: string;
  tickerSymbol: string | null;
  onClose: () => void;
};

export const PositionDetailDrawer: React.FC<Props> = ({
  open,
  portfolioId,
  tickerSymbol,
  onClose,
}) => {
  const dispatch = useDispatch();

  const resolveRequest = useMemo((): ResolveHoldingAccountPositionRequest => {
    return {
      tickerSymbol: tickerSymbol ?? "",
      portfolioId,
    };
  }, [portfolioId, tickerSymbol]);

  const resolveEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.resolve(resolveRequest),
  );

  const apiPosition =
    resolveEndpoint.isFilled && resolveEndpoint.success
      ? resolveEndpoint.data
      : undefined;

  useEffect(() => {
    if (!open || !tickerSymbol) {
      return;
    }
    dispatch(
      actions.holdings.holdingAccountPositions.resolve.request(resolveRequest),
    );
    return () => {
      dispatch(
        actions.holdings.holdingAccountPositions.resolve.clear(resolveRequest),
      );
      dispatch(actions.holdings.holdingAccountPositions.clearLedger());
    };
  }, [dispatch, open, resolveRequest, tickerSymbol]);

  useEffect(() => {
    if (!open || !apiPosition?.id) {
      return;
    }
    dispatch(
      actions.holdings.holdingAccountPositions.loadLedger(apiPosition.id),
    );
  }, [apiPosition?.id, dispatch, open]);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 480 },
            maxWidth: "100%",
            p: 2,
            boxSizing: "border-box",
          },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", columnGap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2">
            {tickerSymbol ?? ""}
          </Typography>
          <TermLabel hint={terms.positionLedgerDrawer.hint}>
            <Typography variant="body2" color="text.secondary">
              {terms.positionSyncedLedger.label}
            </Typography>
          </TermLabel>
        </Box>
        <Button size="small" onClick={onClose}>
          Close
        </Button>
      </Box>
      <Box sx={{ mt: 2, display: "flex", flexDirection: "column", rowGap: 2 }}>
        {resolveEndpoint.isLoading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress
              size={28}
              aria-label="Loading synced brokerage position"
            />
          </Box>
        ) : null}
        {apiPosition ? <PositionLedgerPanel apiPosition={apiPosition} /> : null}
        {resolveEndpoint.isFilled && !resolveEndpoint.success ? (
          <EndpointAlert endpoint={resolveEndpoint} />
        ) : null}
      </Box>
    </Drawer>
  );
};
