import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { selectors } from "features";
import { Box, Typography } from "@mui/material";
import { PageCrumbs, EndpointAlert } from "components/utils";
import { PurchaseTable } from "./purchase-table";
import { PositionLedgerPanel } from "./position-ledger-panel";

export type Props = {};

export const Position: React.FC<Props> = ({}) => {
  const position = useSelector(selectors.holdings.positions.current);
  const account = useSelector(selectors.holdings.accounts.current);
  if (!position) {
    throw new Error(
      "cannot render Position without a current position configured",
    );
  }

  const resolveRequest = useMemo(
    () => ({
      holdingAccountId: account?.id ?? "",
      tickerSymbol: position.ticker.symbol,
      portfolioId: account?.portfolio ?? undefined,
    }),
    [account, position.ticker.symbol],
  );
  const resolveEndpoint = useSelector(
    selectors.holdings.holdingAccountPositions.resolve(resolveRequest),
  );

  const crumbs = [
    { to: "/app", label: "Portfolios" },
    { to: "/app/accounts", label: "Accounts" },
  ];
  if (account) {
    crumbs.push({
      to: `/app/accounts/${encodeURIComponent(account.id)}`,
      label: account.name,
    });
  }

  const apiPosition =
    resolveEndpoint.isFilled && resolveEndpoint.success
      ? resolveEndpoint.data
      : undefined;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 2 }}>
      <PageCrumbs links={crumbs} />
      <Box sx={{ typography: "h3" }}>{position.ticker.symbol}</Box>
      {resolveEndpoint.isLoading ? (
        <Typography variant="body2" color="text.secondary">
          Loading synced brokerage position…
        </Typography>
      ) : null}
      {apiPosition ? <PositionLedgerPanel apiPosition={apiPosition} /> : null}
      {resolveEndpoint.isFilled && !resolveEndpoint.success ? (
        <EndpointAlert endpoint={resolveEndpoint} />
      ) : null}
      <PurchaseTable />
    </Box>
  );
};
