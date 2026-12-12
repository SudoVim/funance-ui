import React, { useCallback } from "react";
import { useSelector } from "react-redux";
import { selectors } from "features";
import { terms } from "components/terms";
import { Table } from "components/utils";
import dayjs from "dayjs";
import { HoldingAccountPurchase } from "features/holdings/types";
import { DeletePurchaseButton } from "./delete-purchase-button";
import { Box } from "@mui/material";
import { ColoredText } from "./colored-text";
import { FixedNumber } from "./fixed-number";
import { purchaseTypeFromNumber } from "./common";

export type Props = {};

const HEADERS = [
  {
    key: "purchasedAt",
    name: terms.tradeDate.label,
    hint: terms.tradeDate.hint,
  },
  {
    key: "type",
    name: terms.tradeType.label,
    hint: terms.tradeType.hint,
  },
  {
    key: "quantity",
    name: terms.quantity.label,
    hint: terms.quantity.hint,
  },
  {
    key: "price",
    name: terms.price.label,
    hint: terms.price.hint,
  },
  {
    key: "total",
    name: terms.amount.label,
    hint: terms.amount.hint,
  },
  {
    key: "delete",
    name: "",
  },
];

export const PurchaseTable: React.FC<Props> = ({}: Props) => {
  const position = useSelector(selectors.holdings.positions.current);

  const getRow = useCallback((result: HoldingAccountPurchase) => {
    const purchaseType = purchaseTypeFromNumber(result.quantity);
    return {
      key: result.id,
      cells: {
        purchasedAt: (
          <Box sx={{ typography: "body2" }}>
            {dayjs(result.purchased_at).format("MM/DD/YYYY")}
          </Box>
        ),
        type: <ColoredText text={purchaseType} purchaseType={purchaseType} />,
        quantity: <FixedNumber num={result.quantity} />,
        price: <FixedNumber prefix="$" num={result.price} fixed={2} />,
        total: (
          <FixedNumber
            prefix="$"
            num={result.quantity * result.price}
            fixed={2}
          />
        ),
        delete: <DeletePurchaseButton id={result.id} />,
      },
    };
  }, []);

  if (!position) {
    throw new Error(
      "cannot render PurchaseTable without a current position specified",
    );
  }

  return (
    <Table results={position.rawPurchases} headers={HEADERS} getRow={getRow} />
  );
};
