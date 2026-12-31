import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { Box, CircularProgress, Typography } from "@mui/material";
import { selectors } from "features";
import { HoldingAccountPositionApi } from "features/holdings/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { money } from "components/week/format";
import { PositionLedgerSections } from "./positionLedgerSections";
import { PaginatedEndpoint } from "features/api/endpoint";
import { getError } from "features/api/request";

export type Props = {
  apiPosition: HoldingAccountPositionApi;
};

function ledgerLoading(
  endpoints: PaginatedEndpoint<unknown>[],
  isPending: (endpoint: PaginatedEndpoint<unknown>) => boolean,
) {
  return endpoints.some(isPending);
}

function ledgerErrorMessage(
  endpoints: Array<PaginatedEndpoint<unknown>>,
): string | undefined {
  for (const endpoint of endpoints) {
    if (endpoint.isFilled && endpoint.errorData) {
      return (
        getError(endpoint.errorData) ?? "Could not load synced ledger rows."
      );
    }
  }
  return undefined;
}

export const PositionLedgerPanel: React.FC<Props> = ({ apiPosition }) => {
  const actions = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.actions,
  );
  const sales = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.sales,
  );
  const generations = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.generations,
  );
  const availableLots = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.availableLots,
  );
  const actionsEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.actionsEndpoint,
  );
  const salesEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.salesEndpoint,
  );
  const generationsEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.generationsEndpoint,
  );
  const lotsEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.ledger.availableLotsEndpoint,
  );

  const ledgerPending =
    selectors.holdings.holdingAccountPositions.ledger.isPending;

  const loading = useMemo(
    () =>
      ledgerLoading(
        [actionsEndpoint, salesEndpoint, generationsEndpoint, lotsEndpoint],
        ledgerPending,
      ),
    [
      actionsEndpoint,
      generationsEndpoint,
      ledgerPending,
      lotsEndpoint,
      salesEndpoint,
    ],
  );

  const ledgerError = useMemo(
    () =>
      ledgerErrorMessage([
        actionsEndpoint,
        salesEndpoint,
        generationsEndpoint,
        lotsEndpoint,
      ]),
    [actionsEndpoint, generationsEndpoint, lotsEndpoint, salesEndpoint],
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 2 }}>
      <Box>
        <TermLabel hint={terms.positionSyncedLedger.hint}>
          <Typography variant="h6">
            {terms.positionSyncedLedger.label}
          </Typography>
        </TermLabel>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(4, minmax(0, 1fr))",
            },
            columnGap: 2,
            rowGap: 1,
            mt: 1,
          }}
        >
          <Typography variant="body2">
            <Box component="span" sx={{ fontWeight: 600 }}>
              {terms.shares.label}:{" "}
            </Box>
            {apiPosition.quantity}
          </Typography>
          <Typography variant="body2">
            <Box component="span" sx={{ fontWeight: 600 }}>
              {terms.costBasis.label}:{" "}
            </Box>
            {apiPosition.cost_basis != null
              ? money(apiPosition.cost_basis)
              : "—"}
          </Typography>
          <Typography variant="body2">
            <Box component="span" sx={{ fontWeight: 600 }}>
              {terms.realizedProfit.label}:{" "}
            </Box>
            {money(apiPosition.total_sale_profit)}
          </Typography>
          <Typography variant="body2">
            <TermLabel hint={terms.generationProfit.hint}>
              <Box component="span" sx={{ fontWeight: 600 }}>
                {terms.generationProfit.label}:{" "}
              </Box>
            </TermLabel>
            {money(apiPosition.total_generation_profit)}
          </Typography>
        </Box>
      </Box>
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={28} aria-label="Loading synced ledger rows" />
        </Box>
      ) : (
        <PositionLedgerSections
          actions={actions}
          sales={sales}
          generations={generations}
          availableLots={availableLots}
        />
      )}
      {ledgerError ? (
        <Typography variant="body2" color="error">
          {ledgerError}
        </Typography>
      ) : null}
    </Box>
  );
};
