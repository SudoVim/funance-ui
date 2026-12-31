import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useParams } from "react-router";
import { Box, Button, TextField, Typography } from "@mui/material";
import { actions, selectors } from "features";
import { getError } from "features/api/request";
import {
  Allocation,
  AllocationHistory,
  CandlePeriod,
  Portfolio,
  TickerCandles,
  WeekState,
} from "features/week/types";

type WeekRootState = { week: WeekState };
import { terms } from "components/terms";
import { Figure } from "components/dashboard/Figure";
import { FigureRow } from "components/dashboard/FigureRow";
import {
  fundDashboardPath,
  tickerDashboardPath,
} from "components/dashboard/paths";
import {
  PortfolioName,
  ScopeCrumbs,
  ScopeLayout,
  ScopeTitle,
} from "components/dashboard/scope";
import { pageResults } from "components/week/format";
import { selectAllocationHistoryForFundTicker } from "./allocationHistorySlice";
import { CandleChart } from "./CandleChart";
import { ConfidenceCadenceDelta } from "./ConfidenceCadenceDelta";
import { ConfidencePageSkeleton } from "./PageSkeletons";
import { ConfidenceTrendChart } from "./ConfidenceTrendChart";
import { RecentActivityPanel } from "./RecentActivityPanel";
import { useHeldPage, useHeldRetrieve } from "./heldRetrieve";
import { overlayFundAllocation } from "./savedRows";
import { dispatchConfidenceSave } from "./confidenceSave";
import {
  CANDLE_CHART_LIMIT,
  CADENCE_LABELS,
  CONFIDENCE_PRESETS,
  breakShare,
  cadencePrompt,
  cadenceRecommended,
  localCalendarDay,
  parseConfidenceInput,
  trendPoints,
} from "./confidenceView";
import {
  confidenceCadenceDeltas,
  mergeAllocationHistoryPages,
  previousAllocationHistoryRow,
} from "./confidenceDelta";
import { dispatchMissingAllocationHistoryPages } from "./confidenceHistoryFetch";
import { CANDLE_PERIODS, confidenceInteger } from "./fundVersionView";
import { fundVersionPath, portfolioVersionPath } from "./paths";
import { TradeWindowBadge } from "./TradeWindowBadge";
import {
  isPlannedPositionSell,
  tradeWindowAsOfParam,
  tradeWindowBadgeModel,
} from "./tradeWindowWarning";
import { versionLabel, versionPlanningEditable } from "./versionView";

const PAGE = { page: 1 };

const PERIOD_TERMS = {
  weekly: terms.weeklyConfidence,
  monthly: terms.monthlyConfidence,
  quarterly: terms.quarterlyConfidence,
} as const;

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

function confidenceValue(allocation: Allocation, period: CandlePeriod): number {
  if (period === "weekly") {
    return allocation.weekly_confidence;
  }
  if (period === "monthly") {
    return allocation.monthly_confidence;
  }
  return allocation.quarterly_confidence;
}

export const ConfidencePage: React.FC = () => {
  const {
    portfolioId = "",
    versionId = "",
    fundVersionId = "",
    symbol = "",
  } = useParams();
  const dispatch = useDispatch();
  const portfoliosPage = useSelector(selectors.week.portfolios(PAGE));
  const versionEndpoint = useSelector(selectors.week.version(versionId));
  const fundEndpoint = useSelector(selectors.week.fundVersion(fundVersionId));
  const liveFund =
    fundEndpoint.isFilled && fundEndpoint.success ? fundEndpoint.data : null;
  const version = useHeldRetrieve(versionEndpoint, versionId);
  const retrievedFund = useHeldRetrieve(fundEndpoint, fundVersionId);
  const [savedAllocation, setSavedAllocation] = useState<Allocation | null>(
    null,
  );
  const fund = retrievedFund
    ? overlayFundAllocation(retrievedFund, savedAllocation)
    : null;
  const allocation =
    fund?.allocations.find((item) => item.ticker === symbol) ?? null;
  const historyPage = useSelector(
    selectors.week.allocationHistory({
      ...PAGE,
      fund: fund?.fund,
      ticker: symbol,
    }),
  );
  const allocationHistoryRoot = useSelector(
    (state: WeekRootState) => state.week.allocationHistory,
  );
  const scopedHistory = useMemo(
    () =>
      selectAllocationHistoryForFundTicker(
        allocationHistoryRoot,
        fund?.fund,
        symbol,
      ),
    [allocationHistoryRoot, fund?.fund, symbol],
  );
  const heldHistoryPage = useHeldPage(
    historyPage,
    `${fund?.fund ?? ""}:${symbol}`,
  );
  const weekly = useSelector(
    selectors.week.tickerCandles(symbol, "weekly", CANDLE_CHART_LIMIT),
  );
  const monthly = useSelector(
    selectors.week.tickerCandles(symbol, "monthly", CANDLE_CHART_LIMIT),
  );
  const quarterly = useSelector(
    selectors.week.tickerCandles(symbol, "quarterly", CANDLE_CHART_LIMIT),
  );
  const saved = useSelector(
    selectors.week.updateAllocation(allocation?.id ?? ""),
  );
  const savedHere = useRef(false);
  const refreshAfterSave = useRef(false);
  const positionActionForTradeWindowRef = useRef<string | null | undefined>(
    undefined,
  );
  const [historyFetchPass, setHistoryFetchPass] = useState(0);
  const [draft, setDraft] = useState<{
    weekly: string;
    monthly: string;
    quarterly: string;
  } | null>(null);

  useEffect(() => {
    if (allocation?.version_action != null) {
      positionActionForTradeWindowRef.current = allocation.version_action;
      return;
    }
    if (fundEndpoint.isFilled && fundEndpoint.success) {
      const found = fundEndpoint.data.allocations.find(
        (item) => item.ticker === symbol,
      );
      if (found) {
        positionActionForTradeWindowRef.current = found.version_action;
      }
    }
  }, [allocation?.version_action, fundEndpoint, symbol]);

  const tradeWindowAsOf = useCallback(
    () =>
      tradeWindowAsOfParam(new Date(), {
        plannedSell: isPlannedPositionSell(
          positionActionForTradeWindowRef.current,
        ),
      }),
    [],
  );

  const reload = useCallback(() => {
    const as_of = tradeWindowAsOf();
    dispatch(actions.week.versions.retrieve.request({ id: versionId }));
    dispatch(
      actions.week.fundVersions.retrieve.request({ id: fundVersionId, as_of }),
    );
    if (fund?.fund) {
      setHistoryFetchPass((pass) => pass + 1);
    }
  }, [dispatch, fund?.fund, fundVersionId, tradeWindowAsOf, versionId]);

  useEffect(() => {
    const as_of = tradeWindowAsOf();
    dispatch(actions.week.portfolios.list.fetchPage(PAGE));
    dispatch(actions.week.versions.retrieve.request({ id: versionId }));
    dispatch(
      actions.week.fundVersions.retrieve.request({ id: fundVersionId, as_of }),
    );
  }, [dispatch, fundVersionId, portfolioId, tradeWindowAsOf, versionId]);

  useEffect(() => {
    if (!fundEndpoint.isFilled || !fundEndpoint.success) {
      return;
    }
    const expectedAsOf = tradeWindowAsOf();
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
  }, [dispatch, fundEndpoint, fundVersionId, tradeWindowAsOf]);

  useEffect(() => {
    if (!fund?.fund) {
      return;
    }
    dispatch(
      actions.week.allocationHistory.list.fetchPage({
        ...PAGE,
        fund: fund.fund,
        ticker: symbol,
      }),
    );
  }, [dispatch, fund?.fund, historyFetchPass, symbol]);

  useEffect(() => {
    if (!fund?.fund || !allocation?.id || !scopedHistory.isFilled) {
      return;
    }
    dispatchMissingAllocationHistoryPages(dispatch, {
      fund: fund.fund,
      ticker: symbol,
      currentAllocationId: allocation.id,
      endpoint: scopedHistory,
    });
  }, [
    allocation?.id,
    dispatch,
    fund?.fund,
    historyFetchPass,
    scopedHistory,
    symbol,
  ]);

  const versionActive = Boolean(version?.active);
  const planningEditable = version ? versionPlanningEditable(version) : false;
  const allocationId = allocation?.id ?? "";
  const weeklyConfidence = allocation?.weekly_confidence;
  const monthlyConfidence = allocation?.monthly_confidence;
  const quarterlyConfidence = allocation?.quarterly_confidence;

  useEffect(() => {
    if (!refreshAfterSave.current || !liveFund) {
      return;
    }
    refreshAfterSave.current = false;
    setSavedAllocation(null);
  }, [liveFund]);

  useEffect(() => {
    if (!versionActive || !allocationId) {
      return;
    }
    for (const period of CANDLE_PERIODS) {
      dispatch(
        actions.week.tickerCandles.request({
          symbol,
          period,
          limit: CANDLE_CHART_LIMIT,
        }),
      );
    }
  }, [allocationId, dispatch, symbol, versionActive]);

  useEffect(() => {
    setDraft(null);
  }, [allocationId, monthlyConfidence, quarterlyConfidence, weeklyConfidence]);

  useEffect(() => {
    if (!allocation || !saved.isFilled) {
      return;
    }
    if (!saved.success) {
      savedHere.current = false;
      return;
    }
    if (savedHere.current) {
      savedHere.current = false;
      setSavedAllocation(saved.data);
      refreshAfterSave.current = true;
      reload();
    }
    dispatch(actions.week.updateAllocation.clear({ id: allocation.id }));
  }, [allocation, dispatch, reload, saved]);

  const portfolios = pageResults<Portfolio>(portfoliosPage);
  const portfolio = portfolios.find((item) => item.id === portfolioId);
  const mergedHistory = useMemo(() => {
    if (!fund?.fund || !scopedHistory.isFilled) {
      return pageResults<AllocationHistory>(heldHistoryPage);
    }
    return mergeAllocationHistoryPages(scopedHistory, fund.fund, symbol);
  }, [fund?.fund, heldHistoryPage, scopedHistory, symbol]);
  const [heldHistory, setHeldHistory] = useState<AllocationHistory[]>([]);
  useEffect(() => {
    if (mergedHistory.length > 0) {
      setHeldHistory(mergedHistory);
    }
  }, [mergedHistory]);
  const history = mergedHistory.length > 0 ? mergedHistory : heldHistory;
  const priorHistoryRow =
    scopedHistory.isFilled && allocation && fund?.fund
      ? previousAllocationHistoryRow(
          scopedHistory,
          fund.fund,
          symbol,
          allocation.id,
        )
      : null;
  const cadenceDeltas = allocation
    ? confidenceCadenceDeltas(priorHistoryRow, allocation)
    : null;
  const candles = {
    weekly: candleData(weekly),
    monthly: candleData(monthly),
    quarterly: candleData(quarterly),
  };
  const values = {
    weekly:
      draft?.weekly ?? (allocation ? String(allocation.weekly_confidence) : ""),
    monthly:
      draft?.monthly ??
      (allocation ? String(allocation.monthly_confidence) : ""),
    quarterly:
      draft?.quarterly ??
      (allocation ? String(allocation.quarterly_confidence) : ""),
  };
  const setCadence = (period: CandlePeriod, value: string) => {
    setDraft({
      weekly: values.weekly,
      monthly: values.monthly,
      quarterly: values.quarterly,
      [period]: value,
    });
  };
  const parsed = {
    weekly: parseConfidenceInput(values.weekly),
    monthly: parseConfidenceInput(values.monthly),
    quarterly: parseConfidenceInput(values.quarterly),
  };
  const canSave =
    parsed.weekly != null && parsed.monthly != null && parsed.quarterly != null;
  const today = localCalendarDay();
  const saveError =
    saved.isFilled && !saved.success
      ? (getError(saved.errorData) ?? "Could not save confidence.")
      : null;

  if (!version || !fund) {
    if (!versionEndpoint.isFilled || !fundEndpoint.isFilled) {
      return <ConfidencePageSkeleton />;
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
  if (!allocation) {
    return <Typography>This ticker is not on this fund version.</Typography>;
  }

  const saveConfidence = () => {
    dispatchConfidenceSave(dispatch, {
      planningEditable,
      allocationId: allocation.id,
      parsed,
      onWillDispatch: () => {
        savedHere.current = true;
      },
    });
  };

  const tradeWindowBadge = tradeWindowBadgeModel(
    allocation,
    {
      trade_window_as_of: fund.trade_window_as_of,
      trade_window_days: fund.trade_window_days,
    },
    {
      label: terms.tradeWindowBadge.label,
      hintLead: terms.tradeWindowBadge.hintLead,
      hintTail: terms.tradeWindowBadge.hintTail,
    },
  );

  return (
    <ScopeLayout>
      <ScopeCrumbs
        links={[
          { to: "/app", label: "Portfolios" },
          {
            to: portfolioVersionPath(portfolioId, versionId),
            label: versionLabel(version),
          },
          {
            to: fundVersionPath(portfolioId, versionId, fundVersionId),
            label: fund.fund_name,
          },
        ]}
      />
      <ScopeTitle>
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            columnGap: 1,
            rowGap: 0.5,
            flexWrap: "wrap",
          }}
        >
          <Typography
            component={RouterLink}
            to={tickerDashboardPath(portfolioId, fund.fund, allocation.ticker)}
            variant="h5"
            sx={{ color: "inherit", textDecoration: "none" }}
          >
            {allocation.ticker}
          </Typography>
          {tradeWindowBadge && <TradeWindowBadge badge={tradeWindowBadge} />}
        </Box>
      </ScopeTitle>
      <PortfolioName>{portfolio?.name ?? "Portfolio"}</PortfolioName>
      <Typography variant="body2" color="text.secondary">
        {terms.allocationConfidence.hint}
      </Typography>
      {fund?.fund && (
        <RecentActivityPanel
          portfolioId={portfolioId}
          asOf={tradeWindowAsOf()}
          fund={fund.fund}
          ticker={symbol}
        />
      )}
      {!planningEditable && cadenceDeltas && (
        <>
          <FigureRow>
            {CANDLE_PERIODS.map((period) => (
              <Figure
                key={period}
                {...PERIOD_TERMS[period]}
                value={confidenceInteger(confidenceValue(allocation, period))}
                marker={`${allocation.id}-${period}`}
              />
            ))}
          </FigureRow>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              columnGap: 2,
              rowGap: 0.5,
              pb: 1,
            }}
          >
            {CANDLE_PERIODS.map((period) => (
              <Box
                key={`${period}-delta`}
                sx={{
                  display: "flex",
                  alignItems: "baseline",
                  columnGap: 0.75,
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {PERIOD_TERMS[period].label} vs prior
                </Typography>
                <ConfidenceCadenceDelta
                  change={cadenceDeltas[period]}
                  marker={`${allocation.id}-${period}-delta`}
                />
              </Box>
            ))}
          </Box>
        </>
      )}
      {planningEditable &&
        CANDLE_PERIODS.map((period) => {
          const reading = candles[period];
          const probabilities = reading?.break_probabilities;
          return (
            <Box
              key={period}
              data-cadence={period}
              sx={{
                display: "flex",
                flexDirection: "column",
                rowGap: 1,
                py: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "baseline",
                  columnGap: 1.5,
                  rowGap: 0.5,
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="h6">{CADENCE_LABELS[period]}</Typography>
                {cadenceRecommended(period, today) && (
                  <Typography variant="body2" color="text.secondary">
                    {cadencePrompt(period)}
                  </Typography>
                )}
                {cadenceDeltas && (
                  <ConfidenceCadenceDelta
                    change={cadenceDeltas[period]}
                    marker={`${allocation.id}-${period}-delta`}
                  />
                )}
              </Box>
              <>
                <CandleChart candles={reading} label={CADENCE_LABELS[period]} />
                <FigureRow>
                  <Figure
                    {...terms.breakUp}
                    value={
                      probabilities?.available
                        ? breakShare(probabilities.upside)
                        : "unseen"
                    }
                    marker={`${period}-up`}
                  />
                  <Figure
                    {...terms.breakDown}
                    value={
                      probabilities?.available
                        ? breakShare(probabilities.downside)
                        : "unseen"
                    }
                    marker={`${period}-down`}
                  />
                  <Figure
                    {...terms.breakInside}
                    value={
                      probabilities?.available
                        ? breakShare(probabilities.inside)
                        : "unseen"
                    }
                    marker={`${period}-inside`}
                  />
                </FigureRow>
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    columnGap: 1,
                    rowGap: 1,
                  }}
                >
                  {CONFIDENCE_PRESETS.map((preset) => (
                    <Button
                      key={preset}
                      variant={
                        values[period] === String(preset)
                          ? "contained"
                          : "outlined"
                      }
                      onClick={() => setCadence(period, String(preset))}
                      sx={{
                        minHeight: { xs: 44, sm: 36 },
                        minWidth: { xs: 44, sm: 48 },
                      }}
                    >
                      {preset}
                    </Button>
                  ))}
                </Box>
                <TextField
                  label={PERIOD_TERMS[period].label}
                  size="small"
                  value={values[period]}
                  onChange={(event) => setCadence(period, event.target.value)}
                  error={parseConfidenceInput(values[period]) == null}
                  helperText={
                    parseConfidenceInput(values[period]) == null
                      ? "Enter a whole number from 0 to 100"
                      : undefined
                  }
                  slotProps={{ htmlInput: { inputMode: "numeric" } }}
                  sx={{
                    minWidth: 0,
                    width: { xs: "100%", sm: 180 },
                    maxWidth: "100%",
                  }}
                />
              </>
            </Box>
          );
        })}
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
            variant="contained"
            disabled={!canSave || saved.isLoading === true}
            onClick={saveConfidence}
            sx={{
              minHeight: { xs: 44, sm: 36 },
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Save confidence
          </Button>
          {saveError && (
            <Typography variant="body2" color="error" sx={{ width: "100%" }}>
              {saveError}
            </Typography>
          )}
        </Box>
      )}
      <Typography variant="h6">{terms.confidenceTrend.label}</Typography>
      <Typography variant="body2" color="text.secondary">
        {terms.confidenceTrend.hint}
      </Typography>
      {!heldHistoryPage.isFilled ? (
        <Typography variant="body2">Loading confidence history…</Typography>
      ) : !heldHistoryPage.success ? (
        <Typography variant="body2">
          Confidence history is unavailable.
        </Typography>
      ) : (
        <ConfidenceTrendChart points={trendPoints(history, allocation.id)} />
      )}
      <Typography
        component={RouterLink}
        to={fundDashboardPath(portfolioId, fund.fund)}
        variant="body2"
      >
        {fund.fund_name}
      </Typography>
    </ScopeLayout>
  );
};
