import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink } from "react-router";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { FundVersion } from "features/week/types";
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { fundDashboardPath } from "components/dashboard/paths";
import { fundVersionPath } from "./paths";
import { money, percent } from "components/week/format";
import { ConfidenceRolledUpDelta } from "./ConfidenceRolledUpDelta";
import { rolledUpConfidenceDeltaPoints } from "./confidenceDelta";
import {
  sumAllocationFundShares,
  totalFundSharesDetail,
} from "./fundVersionView";
import {
  ActionTone,
  FUND_ACTIONS,
  VersionFundRow,
  actionTone,
  actionUsesShares,
  fundActionPill,
  holdIndividualPill,
  moneyDelta,
} from "./versionView";
import {
  suggestedPortfolioShareDetail,
  toneForShareChange,
} from "./suggestedSharesView";

export type Props = {
  fund: VersionFundRow;
  currentValue: string | null;
  editable: boolean;
  portfolioId?: string;
  versionId?: string;
  onSaved: (saved: FundVersion) => void;
};

const fieldSx = {
  minWidth: 0,
  width: { xs: "100%", sm: 160 },
  maxWidth: "100%",
};

export function parseShareInput(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function toneFor(delta: number | null): "up" | "down" | "flat" {
  if (delta == null || delta === 0) {
    return "flat";
  }
  return delta > 0 ? "up" : "down";
}

function actionInk(tone: ActionTone): string {
  if (tone === "add") {
    return "secondary.main";
  }
  if (tone === "remove") {
    return "primary.main";
  }
  return "text.primary";
}

function actionPill(action: string, label: string, tone: ActionTone) {
  const ink = actionInk(tone);
  return (
    <Typography
      variant="body2"
      data-fund-action={action}
      data-action-tone={tone}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        px: 1,
        py: 0.25,
        border: 1,
        borderRadius: 999,
        borderColor: tone === "flat" ? "divider" : ink,
        fontWeight: 700,
        letterSpacing: 0.3,
        lineHeight: 1.4,
        color: ink,
      }}
    >
      {label}
    </Typography>
  );
}

export const FundVersionRow: React.FC<Props> = ({
  fund,
  currentValue,
  editable,
  portfolioId,
  versionId,
  onSaved,
}) => {
  const dispatch = useDispatch();
  const saved = useSelector(selectors.week.updateFundVersion(fund.id));
  const savedHere = useRef(false);
  const [portfolioShares, setPortfolioShares] = useState(
    String(fund.portfolio_shares),
  );
  const [versionAction, setVersionAction] = useState(
    fund.version_action ?? "HOLD",
  );
  const [modifyShares, setModifyShares] = useState(String(fund.modify_shares));
  const parsedPortfolioShares = parseShareInput(portfolioShares);
  const usesModifyShares = actionUsesShares(versionAction);
  const parsedModifyShares = usesModifyShares
    ? parseShareInput(modifyShares)
    : fund.modify_shares;
  const sharesValid =
    parsedPortfolioShares != null && parsedModifyShares != null;
  const saveError =
    saved.isFilled && !saved.success
      ? (getError(saved.errorData) ?? "Could not save this fund.")
      : null;

  useEffect(() => {
    setPortfolioShares(String(fund.portfolio_shares));
    setVersionAction(fund.version_action ?? "HOLD");
    setModifyShares(String(fund.modify_shares));
  }, [fund]);

  useEffect(() => {
    if (!saved.isFilled) {
      return;
    }
    if (!saved.success) {
      savedHere.current = false;
      return;
    }
    if (savedHere.current) {
      savedHere.current = false;
      if (saved.success) {
        onSaved(saved.data);
      }
    }
    dispatch(actions.week.updateFundVersion.clear({ id: fund.id }));
  }, [saved, onSaved, dispatch, fund.id]);

  const change = moneyDelta(currentValue, fund.start_value);
  const gap = editable ? moneyDelta(fund.budget, currentValue) : null;
  const pill = fundActionPill(fund);
  const individual = holdIndividualPill(
    versionAction,
    fund.allocationActions ?? fund.allocations,
  );
  const selectedTone = actionTone(versionAction);
  const fundPath =
    portfolioId && fund.fund ? fundDashboardPath(portfolioId, fund.fund) : null;
  const planPath =
    portfolioId && versionId
      ? fundVersionPath(portfolioId, versionId, fund.id)
      : null;
  const allocatedFundShares = sumAllocationFundShares(
    fund.allocationActions ?? fund.allocations ?? [],
  );

  const saveFund = () => {
    if (parsedPortfolioShares == null || parsedModifyShares == null) {
      return;
    }
    savedHere.current = true;
    dispatch(
      actions.week.updateFundVersion.request({
        id: fund.id,
        portfolio_shares: parsedPortfolioShares,
        version_action: versionAction,
        modify_shares: parsedModifyShares,
      }),
    );
  };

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
        {fundPath ? (
          <Typography
            component={RouterLink}
            to={fundPath}
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              color: "inherit",
              textDecoration: "none",
            }}
          >
            {fund.fund_name}
          </Typography>
        ) : (
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {fund.fund_name}
          </Typography>
        )}
        {planPath && (
          <Typography
            component={RouterLink}
            to={planPath}
            variant="body2"
            sx={{ color: "inherit", textDecoration: "none" }}
          >
            Positions
          </Typography>
        )}
        {editable ? (
          <>
            <TextField
              select
              label={terms.versionAction.label}
              size="small"
              value={versionAction}
              onChange={(event) => setVersionAction(event.target.value)}
              sx={{
                minWidth: { xs: 0, sm: 160 },
                width: { xs: "100%", sm: "auto" },
                maxWidth: "100%",
                "& .MuiSelect-select": {
                  color: actionInk(selectedTone),
                  fontWeight: 700,
                },
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor:
                    selectedTone === "flat"
                      ? undefined
                      : actionInk(selectedTone),
                },
              }}
            >
              {FUND_ACTIONS.map((action) => (
                <MenuItem key={action} value={action}>
                  {action}
                </MenuItem>
              ))}
            </TextField>
            {individual &&
              actionPill(versionAction, individual.label, individual.tone)}
          </>
        ) : (
          actionPill(fund.version_action ?? "", pill.label, pill.tone)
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
          valueCompanion={
            <ConfidenceRolledUpDelta
              change={rolledUpConfidenceDeltaPoints(
                fund.confidence_percentage,
                fund.previous_confidence_percentage,
              )}
              marker={`${fund.id}-confidence-delta`}
            />
          }
          marker={`${fund.id}-confidence`}
        />
        <Figure
          {...terms.totalFundShares}
          value={fund.shares == null ? "—" : String(fund.shares)}
          detail={totalFundSharesDetail(
            allocatedFundShares,
            fund.remaining_shares,
          )}
          marker={`${fund.id}-total-fund-shares`}
        />
        <Figure
          {...terms.suggestedPortfolioShares}
          value={
            fund.suggested_portfolio_shares == null
              ? "—"
              : String(fund.suggested_portfolio_shares)
          }
          detail={suggestedPortfolioShareDetail({
            suggested_portfolio_change: fund.suggested_portfolio_change,
            suggested_portfolio_change_value:
              fund.suggested_portfolio_change_value,
          })}
          tone={toneForShareChange(fund.suggested_portfolio_change)}
          marker={`${fund.id}-suggested-portfolio-shares`}
        />
      </FigureRow>
      {editable && (
        <Box
          sx={{
            display: "flex",
            columnGap: 1,
            rowGap: 1,
            flexWrap: "wrap",
            alignItems: "center",
            width: "100%",
          }}
        >
          <TextField
            label={terms.portfolioShares.label}
            size="small"
            value={portfolioShares}
            onChange={(event) => setPortfolioShares(event.target.value)}
            error={parsedPortfolioShares == null}
            helperText={
              parsedPortfolioShares == null ? "Enter a whole number" : undefined
            }
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            sx={fieldSx}
          />
          {usesModifyShares && (
            <TextField
              label={terms.modifyShares.label}
              size="small"
              value={modifyShares}
              onChange={(event) => setModifyShares(event.target.value)}
              error={parseShareInput(modifyShares) == null}
              helperText={
                parseShareInput(modifyShares) == null
                  ? "Enter a whole number"
                  : undefined
              }
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
              sx={fieldSx}
            />
          )}
          <Button
            variant="contained"
            disabled={!sharesValid || saved.isLoading === true}
            onClick={saveFund}
            sx={{
              minHeight: { xs: 44, sm: 36 },
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Save fund
          </Button>
          {saveError && (
            <Typography variant="body2" color="error" sx={{ width: "100%" }}>
              {saveError}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};
