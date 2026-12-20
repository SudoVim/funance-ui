import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { money, percent } from "components/week/format";
import {
  FUND_ACTIONS,
  VersionFundRow,
  fundActionPill,
  moneyDelta,
} from "./versionView";

export type Props = {
  fund: VersionFundRow;
  currentValue: string | null;
  editable: boolean;
  onSaved: () => void;
};

function toneFor(delta: number | null): "up" | "down" | "flat" {
  if (delta == null || delta === 0) {
    return "flat";
  }
  return delta > 0 ? "up" : "down";
}

export const FundVersionRow: React.FC<Props> = ({
  fund,
  currentValue,
  editable,
  onSaved,
}) => {
  const dispatch = useDispatch();
  const saved = useSelector(selectors.week.updateFundVersion(fund.id));
  const [portfolioShares, setPortfolioShares] = useState(
    String(fund.portfolio_shares),
  );
  const [versionAction, setVersionAction] = useState(
    fund.version_action ?? "HOLD",
  );
  const [modifyShares, setModifyShares] = useState(String(fund.modify_shares));

  useEffect(() => {
    setPortfolioShares(String(fund.portfolio_shares));
    setVersionAction(fund.version_action ?? "HOLD");
    setModifyShares(String(fund.modify_shares));
  }, [fund]);

  useEffect(() => {
    if (saved.isFilled && saved.success) {
      onSaved();
    }
  }, [saved, onSaved]);

  const change = moneyDelta(currentValue, fund.start_value);
  const gap = editable ? moneyDelta(fund.budget, currentValue) : null;
  const pill = fundActionPill(fund);

  return (
    <Box
      data-fund-row={fund.id}
      sx={{
        display: "flex",
        flexDirection: "column",
        rowGap: 1,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          columnGap: 1.5,
          rowGap: 1,
          flexWrap: "wrap",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {fund.fund_name}
        </Typography>
        {editable ? (
          <TextField
            select
            label={terms.versionAction.label}
            size="small"
            value={versionAction}
            onChange={(event) => setVersionAction(event.target.value)}
            sx={{ minWidth: 160 }}
          >
            {FUND_ACTIONS.map((action) => (
              <MenuItem key={action} value={action}>
                {action}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <Typography
            variant="body2"
            data-fund-action={fund.version_action ?? ""}
            data-action-tone={pill.tone}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              px: 1,
              py: 0.25,
              border: 1,
              borderRadius: 999,
              borderColor:
                pill.tone === "add"
                  ? "secondary.main"
                  : pill.tone === "remove"
                    ? "primary.main"
                    : "divider",
              fontWeight: 700,
              letterSpacing: 0.3,
              lineHeight: 1.4,
              color:
                pill.tone === "add"
                  ? "secondary.main"
                  : pill.tone === "remove"
                    ? "primary.main"
                    : "text.primary",
            }}
          >
            {pill.label}
          </Typography>
        )}
      </Box>
      <FigureRow>
        <Figure
          label="Start"
          value={money(fund.start_value)}
          marker={`${fund.id}-start`}
        />
        <Figure
          {...terms.marketValue}
          value={money(currentValue)}
          detail={
            change == null
              ? undefined
              : `${change > 0 ? "+" : ""}${money(change)}`
          }
          tone={toneFor(change)}
          marker={`${fund.id}-current`}
        />
        <Figure
          {...terms.budget}
          value={money(fund.budget)}
          detail={`${fund.portfolio_shares} ${
            fund.portfolio_shares === 1 ? "share" : "shares"
          }`}
          marker={`${fund.id}-budget`}
        />
        {editable && (
          <Figure
            {...terms.budgetGap}
            value={gap == null ? "—" : money(gap)}
            tone="flat"
            marker={`${fund.id}-gap`}
          />
        )}
        <Figure
          {...terms.confidence}
          value={
            fund.confidence_percentage == null
              ? "—"
              : percent(fund.confidence_percentage)
          }
          marker={`${fund.id}-confidence`}
        />
        {editable && (
          <Figure
            {...terms.suggestedChange}
            value={
              fund.suggested_portfolio_change == null
                ? "—"
                : String(fund.suggested_portfolio_change)
            }
            detail={
              fund.suggested_portfolio_change_value == null
                ? undefined
                : money(fund.suggested_portfolio_change_value)
            }
            marker={`${fund.id}-suggested`}
          />
        )}
      </FigureRow>
      {editable && (
        <Box
          sx={{
            display: "flex",
            columnGap: 1,
            rowGap: 1,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <TextField
            label={terms.portfolioShares.label}
            size="small"
            value={portfolioShares}
            onChange={(event) => setPortfolioShares(event.target.value)}
          />
          <TextField
            label={terms.modifyShares.label}
            size="small"
            value={modifyShares}
            onChange={(event) => setModifyShares(event.target.value)}
          />
          <Button
            variant="contained"
            onClick={() =>
              dispatch(
                actions.week.updateFundVersion.request({
                  id: fund.id,
                  portfolio_shares: Number(portfolioShares),
                  version_action: versionAction,
                  modify_shares: Number(modifyShares),
                }),
              )
            }
          >
            Save fund
          </Button>
        </Box>
      )}
    </Box>
  );
};
