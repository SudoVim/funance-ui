import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { EndpointAlert } from "components/utils/alerts";
import { HoldingAccount } from "features/holdings/types";
import { CashRow, Position } from "features/week/types";
import { money } from "./format";

export type Props = {
  account: HoldingAccount;
  cashRows: CashRow[];
  positions: Position[];
  onRefresh: () => void;
};

export const AccountCard: React.FC<Props> = ({
  account,
  cashRows,
  positions,
  onRefresh,
}) => {
  const dispatch = useDispatch();
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [filename, setFilename] = useState("");
  const [content, setContent] = useState("");
  const upload = useSelector(selectors.week.uploadDocument(account.id));
  const parsed = useSelector(selectors.week.parsePositions(account.id));
  const tickers = useSelector(selectors.week.updateAccountTickers(account.id));

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const row of cashRows) {
      next[row.id] = row.total;
    }
    setTotals(next);
  }, [cashRows]);

  useEffect(() => {
    if (upload.isFilled && upload.success) {
      setFilename("");
      setContent("");
    }
  }, [upload]);

  return (
    <Box
      sx={{
        border: "1px solid grey",
        borderRadius: "8px",
        padding: 2,
        display: "flex",
        flexDirection: "column",
        rowGap: 1,
      }}
    >
      <Typography variant="h6">{account.name}</Typography>
      <Typography variant="body2">
        Cash on the account: {money(account.available_cash)}
      </Typography>
      {cashRows.map((row) => (
        <Box key={row.id} sx={{ display: "flex", columnGap: 1 }}>
          <TextField
            label={row.name}
            size="small"
            value={totals[row.id] ?? row.total}
            onChange={(event) =>
              setTotals({ ...totals, [row.id]: event.target.value })
            }
          />
          <Button
            variant="outlined"
            onClick={() =>
              dispatch(
                actions.week.updateCash.request({
                  id: row.id,
                  total: totals[row.id] ?? row.total,
                }),
              )
            }
          >
            Save cash
          </Button>
        </Box>
      ))}
      <Box sx={{ display: "flex", columnGap: 1, alignItems: "center" }}>
        <Button variant="outlined" component="label">
          Choose activity CSV
          <input
            hidden
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                return;
              }
              setFilename(file.name);
              void file.text().then(setContent);
            }}
          />
        </Button>
        <Typography variant="body2">{filename || "No file chosen"}</Typography>
        <Button
          variant="contained"
          disabled={!filename || !content}
          onClick={() =>
            dispatch(
              actions.week.uploadDocument.request({
                holdingAccountId: account.id,
                filename,
                content,
              }),
            )
          }
        >
          Upload
        </Button>
      </Box>
      <Box sx={{ display: "flex", columnGap: 1 }}>
        <Button
          variant="outlined"
          onClick={() =>
            dispatch(
              actions.week.updateAccountTickers.request({ id: account.id }),
            )
          }
        >
          Update tickers
        </Button>
        <Button
          variant="outlined"
          onClick={() =>
            dispatch(actions.week.parsePositions.request({ id: account.id }))
          }
        >
          Parse positions
        </Button>
        <Button variant="text" onClick={onRefresh}>
          Refresh positions
        </Button>
      </Box>
      {positions.length === 0 ? (
        <Typography variant="body2">No open positions loaded.</Typography>
      ) : (
        positions.map((position) => (
          <Typography key={position.id} variant="body2">
            {position.ticker_symbol}: {position.quantity ?? "—"} shares, value{" "}
            {money(position.value)}
          </Typography>
        ))
      )}
      <EndpointAlert
        endpoint={upload}
        successMessage="Activity file uploaded."
        showSuccess
      />
      <EndpointAlert
        endpoint={parsed}
        successMessage="Position parse queued."
        showSuccess
      />
      <EndpointAlert
        endpoint={tickers}
        successMessage="Ticker refresh queued."
        showSuccess
      />
    </Box>
  );
};
