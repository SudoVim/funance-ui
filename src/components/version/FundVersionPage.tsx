import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Box, Button, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import { Allocation, Portfolio } from "features/week/types";
import { PreviewAllocationOverlay } from "features/week/previewVersionActions";
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import { fundDashboardPath } from "components/dashboard/paths";
import {
  PortfolioName,
  ScopeCrumbs,
  ScopeLayout,
  ScopeTitle,
} from "components/dashboard/scope";
import { money, pageResults, percent } from "components/week/format";
import { AllocationRow } from "./AllocationRow";
import { PositionDetailDrawer } from "./PositionDetailDrawer";
import { VersionActivityPanel } from "./VersionActivityPanel";
import { ConfidenceRolledUpDelta } from "./ConfidenceRolledUpDelta";
import { rolledUpConfidenceDeltaPoints } from "./confidenceDelta";
import { activityForTicker } from "./versionActivityView";
import {
  fundAvailableInterestRate,
  fundVersionInterestDetail,
  tickerAvailableInterestRate,
} from "./fundVersionAvailableInterest";
import {
  CANDLE_PERIODS,
  allocationCurrentValue,
  fundVersionCurrentValue,
  mergeAllocationRows,
  sortAllocationsByShares,
  sumAllocationFundShares,
  totalFundSharesDetail,
} from "./fundVersionView";
import { useHeldRetrieve } from "./heldRetrieve";
import { FundVersionPageSkeleton } from "./PageSkeletons";
import { portfolioVersionPath } from "./paths";
import {
  allocationTickerKey,
  dropRemovedAllocations,
  overlayAllocations,
} from "./savedRows";
import { useVersionActionPreview } from "./useVersionActionPreview";
import {
  AllocationDraftReport,
  previewByAllocationId,
  previewMoneyDetail,
} from "./versionActionPreview";
import { tradeWindowAsOfForAllocations } from "./tradeWindowWarning";
import {
  fundActionPill,
  moneyDelta,
  versionLabel,
  versionPlanningEditable,
} from "./versionView";
import { FundTemplatePanel } from "./FundTemplatePanel";
import {
  suggestedPortfolioShareDetail,
  toneForShareChange,
} from "./suggestedSharesView";

const PAGE = { page: 1 };

function toneFor(delta: number | null): "up" | "down" | "flat" {
  if (delta == null || delta === 0) {
    return "flat";
  }
  return delta > 0 ? "up" : "down";
}

function actionInk(tone: "add" | "remove" | "flat"): string {
  if (tone === "add") {
    return "secondary.main";
  }
  if (tone === "remove") {
    return "primary.main";
  }
  return "text.primary";
}

function actionPill(
  action: string,
  label: string,
  tone: "add" | "remove" | "flat",
) {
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

export const FundVersionPage: React.FC = () => {
  const { portfolioId = "", versionId = "", fundVersionId = "" } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionEndpoint = useSelector(selectors.week.version(versionId));
  const fundEndpoint = useSelector(selectors.week.fundVersion(fundVersionId));
  const shareAction = useSelector(
    selectors.week.applyShareAction(fundVersionId),
  );
  const versionActions = useSelector(
    selectors.week.applyVersionActions(fundVersionId),
  );
  const allocatePositions = useSelector(
    selectors.week.allocateFromPositions(fundVersionId),
  );
  const syncTemplateTargets = useSelector(
    selectors.week.syncTemplateTargets(fundVersionId),
  );
  const advanceTemplateDca = useSelector(
    selectors.week.advanceTemplateDca(fundVersionId),
  );
  const updateFundVersionAction = useSelector(
    selectors.week.updateFundVersion(fundVersionId),
  );
  const interestEndpoint = useSelector(selectors.week.interest(portfolioId));
  const appliedHere = useRef(false);
  const refreshAfterSave = useRef(false);
  const fundEntityIdRef = useRef<string | undefined>(undefined);
  const allocationsForTradeWindowRef = useRef<
    Array<{ version_action?: string | null }>
  >([]);
  const [savedAllocations, setSavedAllocations] = useState<
    Record<string, Allocation>
  >({});
  const [removedAllocations, setRemovedAllocations] = useState<
    Record<string, Allocation>
  >({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, AllocationDraftReport>>(
    {},
  );
  const [ledgerTicker, setLedgerTicker] = useState<string | null>(null);

  useEffect(() => {
    if (fundEndpoint.isFilled && fundEndpoint.success) {
      allocationsForTradeWindowRef.current =
        fundEndpoint.data.allocations ?? [];
    }
  }, [fundEndpoint]);

  const reload = useCallback(
    (options?: { withActivity?: boolean }) => {
      const as_of = tradeWindowAsOfForAllocations(
        allocationsForTradeWindowRef.current,
      );
      dispatch(actions.week.versions.retrieve.request({ id: versionId }));
      dispatch(
        actions.week.fundVersions.retrieve.request({
          id: fundVersionId,
          as_of,
        }),
      );
      if (options?.withActivity && fundEntityIdRef.current) {
        const as_of = tradeWindowAsOfForAllocations(
          allocationsForTradeWindowRef.current,
        );
        dispatch(
          actions.week.recentActivity.request({
            portfolioId,
            fund: fundEntityIdRef.current,
            as_of,
          }),
        );
      }
    },
    [dispatch, fundVersionId, portfolioId, versionId],
  );

  const onAllocationSaved = useCallback(
    (saved: Allocation) => {
      setSavedAllocations((current) => ({ ...current, [saved.id]: saved }));
      setDrafts((current) => {
        if (!(saved.id in current)) {
          return current;
        }
        const next = { ...current };
        delete next[saved.id];
        return next;
      });
      refreshAfterSave.current = true;
      reload({ withActivity: true });
    },
    [reload],
  );

  const onDraftChange = useCallback(
    (id: string, draft: AllocationDraftReport) => {
      setDrafts((current) => {
        const previous = current[id];
        if (
          previous &&
          previous.invalid === draft.invalid &&
          previous.overlay?.version_action === draft.overlay?.version_action &&
          previous.overlay?.modify_shares === draft.overlay?.modify_shares &&
          Boolean(previous.overlay) === Boolean(draft.overlay)
        ) {
          return current;
        }
        if (!draft.overlay && !draft.invalid) {
          if (!(id in current)) {
            return current;
          }
          const next = { ...current };
          delete next[id];
          return next;
        }
        return { ...current, [id]: draft };
      });
    },
    [],
  );

  const onAllocationRemoved = useCallback(
    (removed: Allocation) => {
      setRemovedAllocations((current) => ({
        ...current,
        [removed.id]: removed,
      }));
      setDrafts((current) => {
        if (!(removed.id in current)) {
          return current;
        }
        const next = { ...current };
        delete next[removed.id];
        return next;
      });
      refreshAfterSave.current = true;
      reload({ withActivity: true });
    },
    [reload],
  );

  useEffect(() => {
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(actions.week.interest.request({ id: portfolioId }));
    reload();
  }, [dispatch, portfolioId, reload]);

  useEffect(() => {
    if (!fundEndpoint.isFilled || !fundEndpoint.success) {
      return;
    }
    const expectedAsOf = tradeWindowAsOfForAllocations(
      fundEndpoint.data.allocations ?? [],
    );
    const asOfFromApi = fundEndpoint.data.trade_window_as_of;
    if (asOfFromApi == null || asOfFromApi === expectedAsOf) {
      return;
    }
    dispatch(
      actions.week.fundVersions.retrieve.request({
        id: fundVersionId,
        as_of: expectedAsOf,
      }),
    );
  }, [dispatch, fundEndpoint, fundVersionId]);

  const liveFund =
    fundEndpoint.isFilled && fundEndpoint.success ? fundEndpoint.data : null;
  const version = useHeldRetrieve(versionEndpoint, versionId);
  const retrievedFund = useHeldRetrieve(fundEndpoint, fundVersionId);
  const overlaidFund =
    retrievedFund && Object.keys(savedAllocations).length > 0
      ? {
          ...retrievedFund,
          allocations: overlayAllocations(
            retrievedFund.allocations,
            savedAllocations,
          ),
        }
      : retrievedFund;
  const fund = overlaidFund
    ? dropRemovedAllocations(overlaidFund, removedAllocations)
    : overlaidFund;
  const fundEntityId = fund?.fund;
  fundEntityIdRef.current = fundEntityId;
  const tradeWindowAsOf = tradeWindowAsOfForAllocations(
    fund?.allocations ?? [],
  );
  const recentActivityEndpoint = useSelector(
    selectors.week.recentActivity(
      portfolioId,
      tradeWindowAsOf,
      fundEntityId ?? "__pending__",
    ),
  );
  const recentActivityData =
    fundEntityId &&
    recentActivityEndpoint.isFilled &&
    recentActivityEndpoint.success &&
    recentActivityEndpoint.data
      ? recentActivityEndpoint.data
      : null;
  const nestedFund = version?.fund_versions.find(
    (item) => item.id === fundVersionId,
  );
  const versionActive = Boolean(version?.active);
  const planningEditable = version ? versionPlanningEditable(version) : false;
  const candleTickers = allocationTickerKey(fund?.allocations);
  const remainingAllocationIds = new Set(
    (fund?.allocations ?? []).map((allocation) => allocation.id),
  );
  const draftReports = Object.entries(drafts)
    .filter(([id]) => remainingAllocationIds.has(id))
    .map(([, draft]) => draft);
  const previewPaused = draftReports.some((draft) => draft.invalid);
  const previewOverlays: PreviewAllocationOverlay[] = draftReports
    .map((draft) => draft.overlay)
    .filter((overlay): overlay is PreviewAllocationOverlay => overlay != null);
  const {
    preview,
    error: previewError,
    pending: previewPending,
  } = useVersionActionPreview({
    fundVersionId,
    active: planningEditable,
    overlays: previewOverlays,
    paused: previewPaused,
  });
  const previewAllocations = previewByAllocationId(preview?.allocations);

  useEffect(() => {
    if (!fundEntityId) {
      return;
    }
    if (recentActivityEndpoint.isFilled) {
      return;
    }
    dispatch(
      actions.week.recentActivity.request({
        portfolioId,
        fund: fundEntityId,
        as_of: tradeWindowAsOf,
      }),
    );
  }, [
    dispatch,
    fundEntityId,
    portfolioId,
    tradeWindowAsOf,
    recentActivityEndpoint.isFilled,
  ]);

  useEffect(() => {
    if (!refreshAfterSave.current || !liveFund) {
      return;
    }
    refreshAfterSave.current = false;
    setSavedAllocations({});
    setRemovedAllocations({});
  }, [liveFund]);

  useEffect(() => {
    if (!versionActive || !candleTickers) {
      return;
    }
    for (const symbol of candleTickers.split("\n")) {
      for (const period of CANDLE_PERIODS) {
        dispatch(
          actions.week.tickerCandles.request({
            symbol,
            period,
          }),
        );
      }
    }
  }, [candleTickers, dispatch, versionActive]);

  useEffect(() => {
    const finished =
      (shareAction.isFilled && shareAction.success) ||
      (versionActions.isFilled && versionActions.success) ||
      (allocatePositions.isFilled && allocatePositions.success) ||
      (advanceTemplateDca.isFilled && advanceTemplateDca.success) ||
      (updateFundVersionAction.isFilled && updateFundVersionAction.success);
    if (!finished) {
      if (
        (shareAction.isFilled && !shareAction.success) ||
        (versionActions.isFilled && !versionActions.success) ||
        (allocatePositions.isFilled && !allocatePositions.success) ||
        (advanceTemplateDca.isFilled && !advanceTemplateDca.success) ||
        (updateFundVersionAction.isFilled && !updateFundVersionAction.success)
      ) {
        appliedHere.current = false;
      }
      return;
    }
    if (appliedHere.current) {
      appliedHere.current = false;
      refreshAfterSave.current = true;
      setConfirmReset(false);
      reload({ withActivity: true });
    }
    if (shareAction.isFilled && shareAction.success) {
      dispatch(actions.week.applyShareAction.clear({ id: fundVersionId }));
    }
    if (versionActions.isFilled && versionActions.success) {
      dispatch(actions.week.applyVersionActions.clear({ id: fundVersionId }));
    }
    if (allocatePositions.isFilled && allocatePositions.success) {
      dispatch(actions.week.allocateFromPositions.clear({ id: fundVersionId }));
    }
    if (advanceTemplateDca.isFilled && advanceTemplateDca.success) {
      dispatch(actions.week.advanceTemplateDca.clear({ id: fundVersionId }));
    }
    if (updateFundVersionAction.isFilled && updateFundVersionAction.success) {
      dispatch(actions.week.updateFundVersion.clear({ id: fundVersionId }));
    }
  }, [
    shareAction,
    versionActions,
    allocatePositions,
    advanceTemplateDca,
    updateFundVersionAction,
    reload,
    dispatch,
    fundVersionId,
  ]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);

  if (!version || !fund) {
    if (!versionEndpoint.isFilled || !fundEndpoint.isFilled) {
      return <FundVersionPageSkeleton />;
    }
    if (!versionEndpoint.success || !version) {
      return <Typography>Could not load this version.</Typography>;
    }
    return <Typography>Could not load this fund version.</Typography>;
  }
  if (version.portfolio !== portfolioId) {
    return <Typography>This version is not in the portfolio.</Typography>;
  }
  if (fund.portfolio_version !== versionId) {
    return <Typography>This fund is not in the version.</Typography>;
  }

  const currentValue = fundVersionCurrentValue(version, {
    position_value: fund.position_value ?? nestedFund?.position_value,
    end_value: fund.end_value ?? nestedFund?.end_value,
  });
  const change = moneyDelta(
    currentValue,
    fund.start_value ?? nestedFund?.start_value,
  );
  const gap = version.active
    ? moneyDelta(fund.budget ?? nestedFund?.budget, currentValue)
    : null;
  const allocations = sortAllocationsByShares(
    mergeAllocationRows(fund.allocations, nestedFund?.allocations),
  );
  const allocatedFundShares = sumAllocationFundShares(allocations);
  const pill = fundActionPill({
    id: fund.id,
    fund: fund.fund,
    fund_name: fund.fund_name,
    portfolio_shares: fund.portfolio_shares,
    version_action: fund.version_action,
    modify_shares: fund.modify_shares,
    position_value: fund.position_value ?? nestedFund?.position_value ?? "",
    budget: fund.budget ?? nestedFund?.budget ?? "",
    budget_delta: fund.budget_delta ?? nestedFund?.budget_delta ?? "",
    suggested_portfolio_shares: fund.suggested_portfolio_shares ?? null,
    suggested_portfolio_change: fund.suggested_portfolio_change,
    allocationActions: fund.allocations,
  });
  const interestFilled = interestEndpoint.isFilled;
  const interestSuccess = interestEndpoint.isFilled && interestEndpoint.success;
  const fundInterestRate = interestSuccess
    ? fundAvailableInterestRate(interestEndpoint.data, fund.fund)
    : null;

  const glideError =
    advanceTemplateDca.isFilled && !advanceTemplateDca.success
      ? (getError(advanceTemplateDca.errorData) ??
        "Could not glide toward template.")
      : null;

  const applyError =
    shareAction.isFilled && !shareAction.success
      ? (getError(shareAction.errorData) ??
        "Could not apply the fund share action.")
      : versionActions.isFilled && !versionActions.success
        ? (getError(versionActions.errorData) ??
          "Could not apply the position actions.")
        : allocatePositions.isFilled && !allocatePositions.success
          ? (getError(allocatePositions.errorData) ??
            "Could not reset positions to value.")
          : glideError;

  const templateBusy =
    syncTemplateTargets.isLoading === true ||
    advanceTemplateDca.isLoading === true ||
    updateFundVersionAction.isLoading === true;

  const applying =
    shareAction.isLoading === true ||
    versionActions.isLoading === true ||
    allocatePositions.isLoading === true ||
    advanceTemplateDca.isLoading === true;

  const hasTemplate = fund.has_template === true;
  const showTemplateShares = hasTemplate;

  return (
    <ScopeLayout>
      <PositionDetailDrawer
        open={ledgerTicker !== null}
        portfolioId={portfolioId}
        tickerSymbol={ledgerTicker}
        onClose={() => setLedgerTicker(null)}
      />
      <ScopeCrumbs
        links={[
          { to: "/app", label: "Portfolios" },
          {
            to: portfolioVersionPath(portfolioId, versionId),
            label: versionLabel(version),
          },
        ]}
      />
      <ScopeTitle>
        <Typography
          component={RouterLink}
          to={fundDashboardPath(portfolioId, fund.fund)}
          variant="h5"
          sx={{ color: "inherit", textDecoration: "none" }}
        >
          {fund.fund_name}
        </Typography>
      </ScopeTitle>
      <PortfolioName>{portfolio?.name ?? "Portfolio"}</PortfolioName>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          columnGap: 1.5,
          rowGap: 1,
          flexWrap: "wrap",
        }}
      >
        {actionPill(fund.version_action ?? "", pill.label, pill.tone)}
      </Box>
      <FigureRow>
        <Figure
          label="Start"
          value={money(fund.start_value ?? nestedFund?.start_value)}
          marker="fund-start"
        />
        <Figure
          {...terms.marketValue}
          value={money(currentValue)}
          detail={
            change == null
              ? undefined
              : `${change > 0 ? "+" : ""}${money(change)} from start`
          }
          tone={toneFor(change)}
          marker="fund-current"
        />
        <Figure
          {...terms.budget}
          value={money(fund.budget ?? nestedFund?.budget)}
          detail={
            preview
              ? previewMoneyDetail(
                  `${fund.portfolio_shares} ${
                    fund.portfolio_shares === 1 ? "share" : "shares"
                  }`,
                  preview.budget,
                )
              : `${fund.portfolio_shares} ${
                  fund.portfolio_shares === 1 ? "share" : "shares"
                }`
          }
          marker="fund-budget"
        />
        {version.active && (
          <Figure
            {...terms.budgetGap}
            value={gap == null ? "—" : money(gap)}
            detail={
              preview
                ? previewMoneyDetail(undefined, preview.budget_delta)
                : undefined
            }
            tone="flat"
            marker="fund-gap"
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
              marker="fund-confidence-delta"
            />
          }
          marker="fund-confidence"
        />
        <Figure
          {...terms.totalFundShares}
          value={fund.shares == null ? "—" : String(fund.shares)}
          detail={totalFundSharesDetail(
            allocatedFundShares,
            fund.remaining_shares,
          )}
          marker="fund-total-shares"
        />
        <Figure
          {...terms.remainingShares}
          value={
            fund.remaining_shares == null ? "—" : String(fund.remaining_shares)
          }
          marker="fund-remaining"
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
          marker="fund-suggested-portfolio-shares"
        />
        {interestFilled && (
          <Figure
            {...terms.annualizedReturn}
            marker="fund-interest"
            value={
              !interestSuccess
                ? "—"
                : fundInterestRate == null
                  ? "—"
                  : percent(fundInterestRate)
            }
            detail={
              !interestSuccess
                ? `${terms.annualizedReturn.label} is unavailable.`
                : fundVersionInterestDetail(fundInterestRate, version.active)
            }
          />
        )}
      </FigureRow>
      {(fund.active || hasTemplate) && (
        <FundTemplatePanel
          fundId={fund.fund}
          fundVersionId={fundVersionId}
          fundVersionActive={fund.active}
          hasTemplate={hasTemplate}
          templateShiftPercentage={fund.template_shift_percentage}
          portfolioFunds={version.fund_versions ?? []}
          planningEditable={planningEditable}
          templateBusy={templateBusy}
          onTemplateShiftSave={(template_shift_percentage) => {
            appliedHere.current = true;
            dispatch(
              actions.week.updateFundVersion.request({
                id: fundVersionId,
                template_shift_percentage,
              }),
            );
          }}
          onReloadFundVersion={() => reload({ withActivity: true })}
        />
      )}
      {planningEditable && (
        <Box
          sx={{
            display: "flex",
            columnGap: 1,
            rowGap: 1,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <Button
            variant="outlined"
            disabled={applying}
            onClick={() => {
              appliedHere.current = true;
              dispatch(
                actions.week.applyShareAction.request({ id: fundVersionId }),
              );
            }}
            sx={{ minHeight: { xs: 44, sm: 36 } }}
          >
            {terms.applyFundShares.label}
          </Button>
          <Button
            variant="outlined"
            disabled={applying}
            onClick={() => {
              appliedHere.current = true;
              dispatch(
                actions.week.applyVersionActions.request({ id: fundVersionId }),
              );
            }}
            sx={{ minHeight: { xs: 44, sm: 36 } }}
          >
            {terms.applyPositionActions.label}
          </Button>
          {hasTemplate && (
            <Button
              variant="outlined"
              disabled={applying}
              onClick={() => {
                appliedHere.current = true;
                dispatch(
                  actions.week.advanceTemplateDca.request({
                    id: fundVersionId,
                  }),
                );
              }}
              sx={{ minHeight: { xs: 44, sm: 36 } }}
            >
              {terms.glideTowardTemplate.label}
            </Button>
          )}
          {confirmReset ? (
            <>
              <Button
                variant="contained"
                disabled={applying}
                onClick={() => {
                  appliedHere.current = true;
                  dispatch(
                    actions.week.allocateFromPositions.request({
                      id: fundVersionId,
                    }),
                  );
                }}
                sx={{ minHeight: { xs: 44, sm: 36 } }}
              >
                Confirm reset
              </Button>
              <Button
                variant="outlined"
                disabled={applying}
                onClick={() => setConfirmReset(false)}
                sx={{ minHeight: { xs: 44, sm: 36 } }}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button
              variant="outlined"
              disabled={applying}
              onClick={() => setConfirmReset(true)}
              sx={{ minHeight: { xs: 44, sm: 36 } }}
            >
              {terms.resetPositionsToValue.label}
            </Button>
          )}
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ width: "100%" }}
          >
            {confirmReset
              ? "Rewrite fund shares from current position values. This does not place a brokerage order."
              : "Apply uses the saved plan and does not place a brokerage order."}
          </Typography>
          {applyError && (
            <Typography variant="body2" color="error" sx={{ width: "100%" }}>
              {applyError}
            </Typography>
          )}
        </Box>
      )}
      {planningEditable &&
        (previewPending || previewError || previewPaused) && (
          <Typography
            variant="body2"
            color={previewError ? "error" : "text.secondary"}
            data-preview-status={
              previewError ? "error" : previewPaused ? "paused" : "pending"
            }
          >
            {previewError
              ? `${previewError} Editing and saving still work.`
              : previewPaused
                ? "Enter a whole number of shares to preview the new budget."
                : "Previewing the new budget…"}
          </Typography>
        )}
      <VersionActivityPanel versionId={versionId} fund={fund.fund} />
      <Typography variant="h6">Positions</Typography>
      {allocations.length === 0 ? (
        <Typography variant="body2">No positions on this fund.</Typography>
      ) : (
        allocations.map((allocation) => (
          <AllocationRow
            key={allocation.id}
            allocation={allocation}
            currentValue={allocationCurrentValue(version, allocation)}
            editable={planningEditable}
            portfolioId={portfolioId}
            fundId={fund.fund}
            versionId={versionId}
            fundVersionId={fundVersionId}
            preview={previewAllocations[allocation.id] ?? null}
            previewEdited={Boolean(drafts[allocation.id]?.overlay)}
            onDraftChange={planningEditable ? onDraftChange : undefined}
            onOpenLedger={() => setLedgerTicker(allocation.ticker)}
            onSaved={onAllocationSaved}
            onRemoved={onAllocationRemoved}
            tradeWindow={{
              trade_window_as_of: fund.trade_window_as_of,
              trade_window_days: fund.trade_window_days,
            }}
            availableInterestFilled={interestFilled}
            availableInterestSuccess={interestSuccess}
            availableInterestRate={tickerAvailableInterestRate(
              interestSuccess ? interestEndpoint.data : null,
              fund.fund,
              allocation.ticker,
            )}
            versionActive={version.active}
            showTemplateShares={showTemplateShares}
            recentActivity={activityForTicker(
              recentActivityData,
              allocation.ticker,
            )}
            recentActivityWindow={
              recentActivityData
                ? {
                    window_start: recentActivityData.window_start,
                    window_end: recentActivityData.window_end,
                    trade_window_days: recentActivityData.trade_window_days,
                  }
                : null
            }
          />
        ))
      )}
    </ScopeLayout>
  );
};
