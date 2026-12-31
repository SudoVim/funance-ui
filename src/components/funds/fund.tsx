import React from "react";
import { useSelector } from "react-redux";
import { selectors } from "features";
import { Box } from "@mui/material";
import { PageCrumbs } from "components/utils";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { terms } from "components/terms";

export type Props = {};

export const Fund: React.FC<Props> = ({}) => {
  const fund = useSelector(selectors.funds.current);
  if (!fund) {
    return null;
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 2 }}>
      <PageCrumbs
        links={[
          { to: "/app", label: "Portfolios" },
          { to: "/app/funds", label: "Funds" },
        ]}
      />
      <Box sx={{ typography: "h3" }}>{fund.name}</Box>
      <FigureRow>
        <Figure
          {...terms.totalFundShares}
          value={fund.shares == null ? "—" : String(fund.shares)}
          marker="fund-total-shares"
        />
        <Figure
          {...terms.remainingShares}
          value={
            fund.remaining_shares == null ? "—" : String(fund.remaining_shares)
          }
          marker="fund-remaining"
        />
      </FigureRow>
    </Box>
  );
};
