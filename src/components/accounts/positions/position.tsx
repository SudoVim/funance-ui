import React from "react";
import { useSelector } from "react-redux";
import { selectors } from "features";
import { Box } from "@mui/material";
import { PageCrumbs } from "components/utils";
import { PurchaseTable } from "./purchase-table";

export type Props = {};

export const Position: React.FC<Props> = ({}) => {
  const position = useSelector(selectors.holdings.positions.current);
  const account = useSelector(selectors.holdings.accounts.current);
  if (!position) {
    throw new Error(
      "cannot render Position without a current position configured",
    );
  }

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

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 2 }}>
      <PageCrumbs links={crumbs} />
      <Box sx={{ typography: "h3" }}>{position.ticker.symbol}</Box>
      <PurchaseTable />
    </Box>
  );
};
