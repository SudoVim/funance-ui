import React, { useCallback } from "react";
import { useSelector } from "react-redux";
import { selectors } from "features";
import { terms } from "components/terms";
import { Table } from "components/utils";
import { AccountPosition } from "features/holdings/types";

export type Props = {};

const HEADERS = [
  {
    key: "symbol",
    name: terms.symbol.label,
    hint: terms.symbol.hint,
  },
  {
    key: "shares",
    name: terms.shares.label,
    hint: terms.shares.hint,
  },
  {
    key: "costBasisPerShare",
    name: terms.costBasisPerShare.label,
    hint: terms.costBasisPerShare.hint,
  },
  {
    key: "costBasis",
    name: terms.costBasis.label,
    hint: terms.costBasis.hint,
  },
  {
    key: "profit",
    name: terms.realizedGain.label,
    hint: terms.realizedGain.hint,
  },
];

export const PositionTable: React.FC<Props> = ({}: Props) => {
  const account = useSelector(selectors.holdings.accounts.current);
  const sortedPositions = useSelector(selectors.holdings.positions.sorted);

  const getRow = useCallback(
    (result: AccountPosition) => ({
      key: result.ticker.symbol,
      link: `/app/accounts/${encodeURIComponent(
        account?.id || "",
      )}/positions/${encodeURIComponent(result.ticker.symbol)}`,
      cells: {
        symbol: result.ticker.symbol,
        shares: result.shares,
        costBasisPerShare: `$${result.costBasis.toFixed(2)}`,
        costBasis: `$${(result.shares * result.costBasis).toFixed(2)}`,
        profit: `$${result.profit.toFixed(2)}`,
      },
    }),
    [account],
  );

  if (!account || !sortedPositions) {
    throw new Error(
      "necessary current values must be configured to render PositionTable",
    );
  }

  return (
    <Table<AccountPosition>
      results={sortedPositions}
      headers={HEADERS}
      getRow={getRow}
    />
  );
};
