import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink } from "react-router";
import { Box, Button, MenuItem, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { TickerCandles } from "features/week/types";
import { PreviewAllocationBudget } from "features/week/previewVersionActions";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { tickerDashboardPath } from "components/dashboard/paths";
import { money, percent } from "components/week/format";
import { parseShareInput } from "./FundVersionRow";
import { allocationConfidencePath } from "./paths";
import {
  AllocationRowData,
  CANDLE_PERIODS,
  POSITION_ACTIONS,
  budgetDeltaSharesText,
  confidenceInteger,
  positionActionLabel,
  positionActionTone,
  positionActionUsesShares,
  rangeReadingText,
} from "./fundVersionView";
import {
  AllocationDraftReport,
  allocationPreviewChanged,
  allocationPreviewOverlay,
  previewGapSharesDetail,
  previewMoneyDetail,
} from "./versionActionPreview";
import { ConfidenceRolledUpDelta } from "./ConfidenceRolledUpDelta";
import { rolledUpConfidenceDeltaPoints } from "./confidenceDelta";
import { TradeWindowBadge } from "./TradeWindowBadge";
import { fundVersionInterestDetail } from "./fundVersionAvailableInterest";
import {
  TradeWindowContext,
  tradeWindowBadgeModel,
} from "./tradeWindowWarning";
import { ActionTone, moneyDelta } from "./versionView";
import {
  suggestedFundShareDetail,
  toneForShareChange,
} from "./suggestedSharesView";
import { AllocationRecentActivity } from "./AllocationRecentActivity";
import {
  TickerVersionActivity,
  tickerActivityHasRows,
} from "./versionActivityView";

export type RangeReadings = {
  weekly?: TickerCandles | null;
  monthly?: TickerCandles | null;
  quarterly?: TickerCandles | null;
};

export type Props = {
  allocation: AllocationRowData;
  currentValue: string | null;
  editable: boolean;
  portfolioId: string;
  fundId: string;
  versionId: string;
  fundVersionId: string;
  ranges?: RangeReadings;
  preview?: PreviewAllocationBudget | null;
  previewEdited?: boolean;
  tradeWindow?: TradeWindowContext | null;
  recentActivity?: TickerVersionActivity | null;
  recentActivityWindow?: {
    window_start: string;
    window_end: string;
    trade_window_days: number;
  } | null;
  availableInterestFilled?: boolean;
  availableInterestSuccess?: boolean;
  availableInterestRate?: string | null | undefined;
  versionActive?: boolean;
  /** When true, show planning, template target, and brokerage share counts. */
  showTemplateShares?: boolean;
  onDraftChange?: (id: string, draft: AllocationDraftReport) => void;
  onOpenLedger?: () => void;
  onSaved: (saved: AllocationRowData) => void;
  onRemoved: (removed: AllocationRowData) => void;
};

const fieldSx = {
  minWidth: 0,
  width: { xs: "100%", sm: 180 },
  maxWidth: "100%",
};

function toneFor(delta: number | null): "up" | "down" | "flat" {
  if (delta == null || delta === 0) {
    return "flat";
  }
  return delta > 0 ? "up" : "down";
}

function candleData(endpoint: {
  isFilled: boolean;
  success?: boolean;
  data?: TickerCandles;
}): TickerCandles | null {
  if (endpoint.isFilled && endpoint.success && endpoint.data) {
    return endpoint.data;
  }
  return null;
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
      data-position-action={action}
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

const PERIOD_TERMS = {
  weekly: terms.weeklyConfidence,
  monthly: terms.monthlyConfidence,
  quarterly: terms.quarterlyConfidence,
} as const;

export const AllocationRow: React.FC<Props> = ({
  allocation,
  currentValue,
  editable,
  portfolioId,
  fundId,
  versionId,
  fundVersionId,
  ranges: rangesProp,
  preview = null,
  previewEdited = false,
  tradeWindow = null,
  recentActivity = null,
  recentActivityWindow = null,
  availableInterestFilled = false,
  availableInterestSuccess = false,
  availableInterestRate,
  versionActive = true,
  showTemplateShares = false,
  onDraftChange,
  onOpenLedger,
  onSaved,
  onRemoved,
}) => {
  const dispatch = useDispatch();
  const saved = useSelector(selectors.week.updateAllocation(allocation.id));
  const removed = useSelector(selectors.week.deleteAllocation(allocation.id));
  const weekly = useSelector(
    selectors.week.tickerCandles(allocation.ticker, "weekly"),
  );
  const monthly = useSelector(
    selectors.week.tickerCandles(allocation.ticker, "monthly"),
  );
  const quarterly = useSelector(
    selectors.week.tickerCandles(allocation.ticker, "quarterly"),
  );
  const savedHere = useRef(false);
  const removedHere = useRef(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [versionAction, setVersionAction] = useState(
    allocation.version_action || "HOLD",
  );
  const [modifyShares, setModifyShares] = useState(
    String(allocation.modify_shares),
  );
  const usesModifyShares = positionActionUsesShares(versionAction);
  const parsedModifyShares = usesModifyShares
    ? parseShareInput(modifyShares)
    : allocation.modify_shares;
  const saveError =
    saved.isFilled && !saved.success
      ? (getError(saved.errorData) ?? "Could not save this position.")
      : null;
  const draft = editable
    ? allocationPreviewOverlay(allocation, versionAction, modifyShares)
    : { overlay: null, invalid: false };
  const showPreview =
    editable &&
    Boolean(preview) &&
    (previewEdited || allocationPreviewChanged(allocation, preview));
  const removeError =
    removed.isFilled && !removed.success
      ? (getError(removed.errorData) ?? "Could not remove this position.")
      : null;
  const removing = removed.isLoading === true;

  useEffect(() => {
    setVersionAction(allocation.version_action || "HOLD");
    setModifyShares(String(allocation.modify_shares));
  }, [allocation.id, allocation.version_action, allocation.modify_shares]);

  useEffect(() => {
    onDraftChange?.(allocation.id, draft);
  }, [
    allocation.id,
    draft.invalid,
    draft.overlay?.id,
    draft.overlay?.modify_shares,
    draft.overlay?.version_action,
    onDraftChange,
  ]);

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
    dispatch(actions.week.updateAllocation.clear({ id: allocation.id }));
  }, [saved, onSaved, dispatch, allocation.id]);

  useEffect(() => {
    if (!removed.isFilled) {
      return;
    }
    if (!removed.success) {
      removedHere.current = false;
      return;
    }
    if (removedHere.current) {
      removedHere.current = false;
      if (editable) {
        onRemoved(allocation);
      }
    }
    dispatch(actions.week.deleteAllocation.clear({ id: allocation.id }));
  }, [removed, onRemoved, dispatch, allocation, editable]);

  const change = moneyDelta(currentValue, allocation.start_value);
  const gap = editable ? moneyDelta(allocation.budget, currentValue) : null;
  const selectedTone = positionActionTone(versionAction);
  const tickerPath = tickerDashboardPath(
    portfolioId,
    fundId,
    allocation.ticker,
  );
  const confidencePath = allocationConfidencePath(
    portfolioId,
    versionId,
    fundVersionId,
    allocation.ticker,
  );
  const ranges = rangesProp ?? {
    weekly: candleData(weekly),
    monthly: candleData(monthly),
    quarterly: candleData(quarterly),
  };
  const tradeWindowBadge = tradeWindowBadgeModel(allocation, tradeWindow, {
    label: terms.tradeWindowBadge.label,
    hintLead: terms.tradeWindowBadge.hintLead,
    hintTail: terms.tradeWindowBadge.hintTail,
  });

  const savePosition = () => {
    if (parsedModifyShares == null) {
      return;
    }
    savedHere.current = true;
    dispatch(
      actions.week.updateAllocation.request({
        id: allocation.id,
        version_action: versionAction,
        modify_shares: parsedModifyShares,
      }),
    );
  };

  const removePosition = () => {
    removedHere.current = true;
    dispatch(actions.week.deleteAllocation.request({ id: allocation.id }));
  };

  return (
    <Box
      data-allocation-row={allocation.id}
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
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            columnGap: 1,
            rowGap: 0.5,
            flexWrap: "wrap",
            minWidth: 0,
          }}
        >
          <Typography
            component={RouterLink}
            to={tickerPath}
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              color: "inherit",
              textDecoration: "none",
            }}
          >
            {allocation.ticker}
          </Typography>
          {tradeWindowBadge && (
            <Box sx={{ display: { xs: "inline-flex", sm: "none" } }}>
              <TradeWindowBadge badge={tradeWindowBadge} />
            </Box>
          )}
        </Box>
        <Typography
          component={RouterLink}
          to={confidencePath}
          variant="body2"
          sx={{ color: "inherit", textDecoration: "none" }}
        >
          Confidence
        </Typography>
        {onOpenLedger ? (
          <Button
            size="small"
            variant="text"
            aria-label={terms.positionLedgerDrawer.label}
            onClick={onOpenLedger}
            sx={{ minWidth: 0, px: 0.5, textTransform: "none" }}
          >
            <TermLabel hint={terms.positionLedgerDrawer.hint}>
              {terms.positionLedgerDrawer.label}
            </TermLabel>
          </Button>
        ) : null}
        {tradeWindowBadge && (
          <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}>
            <TradeWindowBadge badge={tradeWindowBadge} />
          </Box>
        )}
        {editable ? (
          <TextField
            select
            label={terms.positionAction.label}
            size="small"
            value={versionAction}
            onChange={(event) => setVersionAction(event.target.value)}
            sx={{
              minWidth: { xs: 0, sm: 220 },
              width: { xs: "100%", sm: "auto" },
              maxWidth: "100%",
              "& .MuiSelect-select": {
                color: actionInk(selectedTone),
                fontWeight: 700,
              },
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor:
                  selectedTone === "flat" ? undefined : actionInk(selectedTone),
              },
            }}
          >
            {POSITION_ACTIONS.map((action) => (
              <MenuItem key={action} value={action}>
                {action}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          actionPill(
            allocation.version_action,
            positionActionLabel(
              allocation.version_action,
              allocation.modify_shares,
            ),
            positionActionTone(allocation.version_action),
          )
        )}
      </Box>
      {tickerActivityHasRows(recentActivity) && recentActivity && (
        <AllocationRecentActivity
          activity={recentActivity}
          window={recentActivityWindow}
        />
      )}
      <FigureRow>
        <Figure
          label="Start"
          value={money(allocation.start_value)}
          marker={`${allocation.id}-start`}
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
          marker={`${allocation.id}-current`}
        />
        <Figure
          {...terms.budget}
          value={money(allocation.budget)}
          detail={
            showPreview
              ? previewMoneyDetail(
                  `${allocation.position_shares} held`,
                  preview?.budget,
                )
              : `${allocation.position_shares} held`
          }
          marker={`${allocation.id}-budget`}
        />
        {editable && (
          <Figure
            {...terms.budgetGap}
            value={gap == null ? "—" : money(gap)}
            detail={
              showPreview
                ? previewMoneyDetail(undefined, preview?.budget_delta)
                : undefined
            }
            tone="flat"
            marker={`${allocation.id}-gap`}
          />
        )}
        {editable && (
          <Figure
            {...terms.budgetDeltaShares}
            value={budgetDeltaSharesText(allocation.budget_delta_shares)}
            detail={
              showPreview
                ? previewGapSharesDetail(preview?.budget_delta_shares)
                : undefined
            }
            marker={`${allocation.id}-gap-shares`}
          />
        )}
      </FigureRow>
      <FigureRow>
        {showTemplateShares && (
          <Figure
            {...terms.brokerageShares}
            value={String(allocation.position_shares)}
            marker={`${allocation.id}-brokerage-shares`}
          />
        )}
        <Figure
          {...(showTemplateShares
            ? terms.planningFundShares
            : terms.fundShares)}
          value={String(allocation.shares)}
          marker={`${allocation.id}-shares`}
        />
        {showTemplateShares && (
          <Figure
            {...terms.templateTargetShares}
            value={
              allocation.target_shares == null
                ? "—"
                : String(allocation.target_shares)
            }
            marker={`${allocation.id}-target-shares`}
          />
        )}
        <Figure
          {...terms.suggestedFundShares}
          value={
            allocation.suggested_shares == null
              ? "—"
              : String(allocation.suggested_shares)
          }
          detail={suggestedFundShareDetail(allocation.suggested_change)}
          tone={toneForShareChange(
            allocation.suggested_shares == null
              ? null
              : allocation.suggested_shares - allocation.shares,
          )}
          marker={`${allocation.id}-suggested-shares`}
        />
        <Figure
          {...terms.positionConfidence}
          value={
            allocation.position_confidence_percentage == null
              ? "—"
              : percent(allocation.position_confidence_percentage)
          }
          valueCompanion={
            <ConfidenceRolledUpDelta
              change={rolledUpConfidenceDeltaPoints(
                allocation.position_confidence_percentage,
                allocation.previous_position_confidence_percentage,
              )}
              marker={`${allocation.id}-confidence-delta`}
            />
          }
          marker={`${allocation.id}-confidence`}
        />
        {availableInterestFilled && (
          <Figure
            {...terms.annualizedReturn}
            marker={`${allocation.id}-interest`}
            value={
              !availableInterestSuccess || availableInterestRate === undefined
                ? "—"
                : availableInterestRate == null
                  ? "—"
                  : percent(availableInterestRate)
            }
            detail={
              !availableInterestSuccess
                ? `${terms.annualizedReturn.label} is unavailable.`
                : availableInterestRate === undefined
                  ? undefined
                  : fundVersionInterestDetail(
                      availableInterestRate,
                      versionActive,
                      "position",
                    )
            }
          />
        )}
      </FigureRow>
      <FigureRow>
        {CANDLE_PERIODS.map((period) => (
          <Figure
            key={period}
            {...PERIOD_TERMS[period]}
            value={confidenceInteger(
              period === "weekly"
                ? allocation.weekly_confidence
                : period === "monthly"
                  ? allocation.monthly_confidence
                  : allocation.quarterly_confidence,
            )}
            detail={
              editable ? rangeReadingText(ranges?.[period] ?? null) : undefined
            }
            marker={`${allocation.id}-${period}`}
          />
        ))}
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
          {usesModifyShares && (
            <TextField
              label={terms.positionModifyShares.label}
              size="small"
              value={modifyShares}
              onChange={(event) => setModifyShares(event.target.value)}
              error={parseShareInput(modifyShares) == null}
              helperText={
                parseShareInput(modifyShares) == null
                  ? "Enter a whole number"
                  : undefined
              }
              slotProps={{
                htmlInput: {
                  inputMode: "numeric",
                  "data-modify-shares": allocation.ticker,
                },
              }}
              sx={fieldSx}
            />
          )}
          <Button
            variant="contained"
            disabled={
              parsedModifyShares == null || saved.isLoading === true || removing
            }
            onClick={savePosition}
            sx={{
              minHeight: { xs: 44, sm: 36 },
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Save position
          </Button>
          {confirmRemove ? (
            <>
              <Button
                variant="contained"
                color="error"
                disabled={removing}
                onClick={removePosition}
                sx={{
                  minHeight: { xs: 44, sm: 36 },
                  width: { xs: "100%", sm: "auto" },
                }}
              >
                Confirm remove
              </Button>
              <Button
                variant="outlined"
                disabled={removing}
                onClick={() => setConfirmRemove(false)}
                sx={{
                  minHeight: { xs: 44, sm: 36 },
                  width: { xs: "100%", sm: "auto" },
                }}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button
              variant="outlined"
              color="error"
              disabled={removing}
              onClick={() => setConfirmRemove(true)}
              sx={{
                minHeight: { xs: 44, sm: 36 },
                width: { xs: "100%", sm: "auto" },
              }}
            >
              {terms.removePosition.label}
            </Button>
          )}
          {confirmRemove && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ width: "100%" }}
            >
              {`Remove ${allocation.ticker} from this fund version? The brokerage holding stays in the account.`}
            </Typography>
          )}
          {saveError && (
            <Typography variant="body2" color="error" sx={{ width: "100%" }}>
              {saveError}
            </Typography>
          )}
          {removeError && (
            <Typography variant="body2" color="error" sx={{ width: "100%" }}>
              {removeError}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};
