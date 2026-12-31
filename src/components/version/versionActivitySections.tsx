import React, { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Typography,
} from "@mui/material";
import {
  VersionActivityAction,
  VersionActivityGeneration,
  VersionActivitySale,
} from "features/week/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { money } from "components/week/format";
import {
  activityFundNames,
  capActivityRows,
  tradeActionLabel,
} from "./versionActivityView";

type ExpandState = {
  trades: boolean;
  sales: boolean;
  generations: boolean;
};

const TRADES_GRID_SM =
  "72px minmax(72px, 0.6fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(0, 1fr)";

const TRADES_GRID_COMPACT_SM =
  "minmax(72px, 0.6fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(0, 1fr)";

const SALES_GRID_SM =
  "minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.45fr) minmax(72px, 0.45fr) minmax(72px, 0.45fr) minmax(72px, 0.55fr)";

const GENERATIONS_GRID_SM =
  "minmax(72px, 0.5fr) minmax(72px, 0.45fr) minmax(0, 1fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr)";

const TRADES_TABLE_MIN_WIDTH = 520;
const TRADES_TABLE_MIN_WIDTH_COMPACT = 420;
const SALES_TABLE_MIN_WIDTH = 520;
const GENERATIONS_TABLE_MIN_WIDTH = 440;

const activityGridCellSx = {
  whiteSpace: "nowrap" as const,
  overflow: "hidden",
  textOverflow: "ellipsis",
};

const activityTableScrollSx = {
  width: "100%",
  overflowX: { xs: "visible" as const, sm: "auto" as const },
  WebkitOverflowScrolling: "touch" as const,
};

function ActivityStackedLabel({
  label,
  color,
}: {
  label: string;
  color?: string;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: { sm: "none" },
        fontWeight: 600,
        ...(color ? { color } : {}),
      }}
    >
      {label}:{" "}
    </Box>
  );
}

function ActivityDesktopHeader({
  columns,
  gridTemplateColumns,
}: {
  columns: Array<{ label: string; hint?: string }>;
  gridTemplateColumns: string;
}) {
  return (
    <Box
      sx={{
        display: { xs: "none", sm: "grid" },
        gridTemplateColumns,
        columnGap: 1.5,
        pb: 0.5,
        mb: 0.5,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      {columns.map((column) => (
        <Typography
          key={column.label}
          variant="caption"
          color="text.secondary"
          component="div"
          sx={{ fontWeight: 600, ...activityGridCellSx }}
        >
          {column.hint ? (
            <TermLabel hint={column.hint}>{column.label}</TermLabel>
          ) : (
            column.label
          )}
        </Typography>
      ))}
    </Box>
  );
}

function ShowAllButton({
  hiddenCount,
  onClick,
}: {
  hiddenCount: number;
  onClick: () => void;
}) {
  if (hiddenCount <= 0) {
    return null;
  }
  return (
    <Button size="small" onClick={onClick} sx={{ minHeight: 44, mt: 0.5 }}>
      Show all ({hiddenCount} more)
    </Button>
  );
}

function tradeTone(action: VersionActivityAction["action"]) {
  return action === "buy" ? "secondary.main" : "primary.main";
}

function gainTone(value: string): "up" | "down" | "flat" {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed === 0) {
    return "flat";
  }
  return parsed > 0 ? "up" : "down";
}

export function VersionActivityTrades({
  actions,
  expanded,
  hideTickerColumn = false,
}: {
  actions: VersionActivityAction[];
  expanded: boolean;
  hideTickerColumn?: boolean;
}) {
  const tradesGridSm = hideTickerColumn
    ? TRADES_GRID_COMPACT_SM
    : TRADES_GRID_SM;
  const tradeColumns = hideTickerColumn
    ? [
        terms.tradeDate,
        terms.tradeType,
        terms.quantity,
        terms.price,
        terms.amount,
      ]
    : [
        terms.symbol,
        terms.tradeDate,
        terms.tradeType,
        terms.quantity,
        terms.price,
        terms.amount,
      ];
  const { visible, hiddenCount } = capActivityRows(actions, expanded);
  if (actions.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No trades in this window.
      </Typography>
    );
  }
  const tableMinWidth = hideTickerColumn
    ? TRADES_TABLE_MIN_WIDTH_COMPACT
    : TRADES_TABLE_MIN_WIDTH;

  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionTrades.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: tableMinWidth } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={tradesGridSm}
            columns={tradeColumns}
          />
          {visible.map((row) => (
            <Box
              key={`${row.ticker}:${row.date}:${row.action}:${row.notional}`}
              data-activity-trade={`${row.ticker}:${row.date}`}
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: tradesGridSm,
                },
                columnGap: 1.5,
                rowGap: 0.5,
                py: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              {!hideTickerColumn && (
                <Typography
                  variant="body2"
                  sx={{
                    display: { xs: "inline", sm: "block" },
                    ...activityGridCellSx,
                  }}
                >
                  <Box
                    component="span"
                    sx={{ display: { sm: "none" }, fontWeight: 600 }}
                  >
                    {terms.symbol.label}:{" "}
                  </Box>
                  {row.ticker}
                </Typography>
              )}
              <Typography variant="body2" sx={activityGridCellSx}>
                <Box
                  component="span"
                  sx={{ display: { sm: "none" }, fontWeight: 600 }}
                >
                  {terms.tradeDate.label}:{" "}
                </Box>
                {row.date}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: tradeTone(row.action),
                  ...activityGridCellSx,
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: { sm: "none" },
                    fontWeight: 600,
                    color: "text.primary",
                  }}
                >
                  {terms.tradeType.label}:{" "}
                </Box>
                {tradeActionLabel(row.action)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <Box
                  component="span"
                  sx={{ display: { sm: "none" }, fontWeight: 600 }}
                >
                  {terms.quantity.label}:{" "}
                </Box>
                {row.quantity}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <Box
                  component="span"
                  sx={{ display: { sm: "none" }, fontWeight: 600 }}
                >
                  {terms.price.label}:{" "}
                </Box>
                {money(row.price)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <Box
                  component="span"
                  sx={{ display: { sm: "none" }, fontWeight: 600 }}
                >
                  {terms.amount.label}:{" "}
                </Box>
                {money(row.notional)}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  gridColumn: { sm: "1 / -1" },
                  whiteSpace: "normal",
                  wordBreak: "break-word",
                }}
              >
                {terms.activityFunds.label}: {activityFundNames(row.funds)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && (
        <Typography variant="caption" color="text.secondary">
          {hiddenCount} more trade{hiddenCount === 1 ? "" : "s"} not shown.
        </Typography>
      )}
    </Box>
  );
}

export function VersionActivitySales({
  sales,
  expanded,
}: {
  sales: VersionActivitySale[];
  expanded: boolean;
}) {
  const { visible, hiddenCount } = capActivityRows(sales, expanded);
  if (sales.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No closed lots in this window.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionSalesLots.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: SALES_TABLE_MIN_WIDTH } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={SALES_GRID_SM}
            columns={[
              terms.symbol,
              terms.saleDate,
              { label: "Sale", hint: "Quantity and sale price per share." },
              terms.proceeds,
              terms.purchaseDate,
              terms.versionRealizedGain,
            ]}
          />
          {visible.map((row) => {
            const tone = gainTone(row.realized_gain);
            const gainColor =
              tone === "up"
                ? "secondary.main"
                : tone === "down"
                  ? "primary.main"
                  : "text.primary";
            return (
              <Box
                key={`${row.ticker}:${row.sale_date}:${row.purchase_date}:${row.quantity}`}
                data-activity-sale={`${row.ticker}:${row.sale_date}`}
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr)",
                    sm: SALES_GRID_SM,
                  },
                  columnGap: 1.5,
                  rowGap: 0.5,
                  py: 1,
                  borderTop: 1,
                  borderColor: "divider",
                }}
              >
                <Typography variant="body2" sx={activityGridCellSx}>
                  <ActivityStackedLabel label={terms.symbol.label} />
                  {row.ticker}
                </Typography>
                <Typography variant="body2" sx={activityGridCellSx}>
                  <ActivityStackedLabel label={terms.saleDate.label} />
                  {row.sale_date}
                </Typography>
                <Typography variant="body2" sx={activityGridCellSx}>
                  <ActivityStackedLabel label="Sale" />
                  {row.quantity} @ {money(row.sale_price)}
                </Typography>
                <Typography variant="body2" sx={activityGridCellSx}>
                  <ActivityStackedLabel label={terms.proceeds.label} />
                  {money(row.proceeds)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={activityGridCellSx}
                >
                  <ActivityStackedLabel
                    label={terms.purchaseDate.label}
                    color="text.primary"
                  />
                  {row.purchase_date} @ {money(row.purchase_price)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 700,
                    color: gainColor,
                    ...activityGridCellSx,
                  }}
                >
                  <ActivityStackedLabel
                    label={terms.versionRealizedGain.label}
                    color="text.primary"
                  />
                  {money(row.realized_gain)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    gridColumn: { sm: "1 / -1" },
                    whiteSpace: "normal",
                    wordBreak: "break-word",
                  }}
                >
                  {terms.activityFunds.label}: {activityFundNames(row.funds)}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && (
        <Typography variant="caption" color="text.secondary">
          {hiddenCount} more lot{hiddenCount === 1 ? "" : "s"} not shown.
        </Typography>
      )}
    </Box>
  );
}

export function VersionActivityGenerations({
  generations,
  expanded,
}: {
  generations: VersionActivityGeneration[];
  expanded: boolean;
}) {
  const { visible, hiddenCount } = capActivityRows(generations, expanded);
  if (generations.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No generations in this window.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionGenerations.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: GENERATIONS_TABLE_MIN_WIDTH } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={GENERATIONS_GRID_SM}
            columns={[
              terms.symbol,
              terms.tradeDate,
              terms.generationEvent,
              terms.amount,
              terms.generationCostBasis,
            ]}
          />
          {visible.map((row) => (
            <Box
              key={`${row.ticker}:${row.date}:${row.event}:${row.amount}`}
              data-activity-generation={`${row.ticker}:${row.date}`}
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: GENERATIONS_GRID_SM,
                },
                columnGap: 1.5,
                rowGap: 0.5,
                py: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.symbol.label} />
                {row.ticker}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.tradeDate.label} />
                {row.date}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.generationEvent.label} />
                {row.event}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.amount.label} />
                {money(row.amount)}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={activityGridCellSx}
              >
                <ActivityStackedLabel
                  label={terms.generationCostBasis.label}
                  color="text.primary"
                />
                {money(row.cost_basis)}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  gridColumn: { sm: "1 / -1" },
                  whiteSpace: "normal",
                  wordBreak: "break-word",
                }}
              >
                {terms.activityFunds.label}: {activityFundNames(row.funds)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && (
        <Typography variant="caption" color="text.secondary">
          {hiddenCount} more generation{hiddenCount === 1 ? "" : "s"} not shown.
        </Typography>
      )}
    </Box>
  );
}

type SectionProps = {
  actions: VersionActivityAction[];
  sales: VersionActivitySale[];
  generations: VersionActivityGeneration[];
  compact?: boolean;
};

export function VersionActivitySections({
  actions,
  sales,
  generations,
  compact = false,
}: SectionProps) {
  const [expanded, setExpanded] = useState<ExpandState>({
    trades: false,
    sales: false,
    generations: false,
  });

  const sectionHeader = (term: { label: string; hint?: string }) => (
    <Typography variant="subtitle1" component="div" sx={{ fontWeight: 700 }}>
      <TermLabel hint={term.hint ?? ""}>{term.label}</TermLabel>
    </Typography>
  );

  const desktopColumn = (
    title: { label: string; hint?: string },
    body: React.ReactNode,
    sectionKey: keyof ExpandState,
    hiddenCount: number,
  ) => (
    <Box
      sx={{
        minWidth: 0,
        flex: { lg: "1 1 0" },
        width: { sm: "100%", lg: "auto" },
      }}
    >
      {sectionHeader(title)}
      {body}
      <ShowAllButton
        hiddenCount={expanded[sectionKey] ? 0 : hiddenCount}
        onClick={() =>
          setExpanded((current) => ({ ...current, [sectionKey]: true }))
        }
      />
    </Box>
  );

  const tradesHidden =
    actions.length - capActivityRows(actions, expanded.trades).visible.length;
  const salesHidden =
    sales.length - capActivityRows(sales, expanded.sales).visible.length;
  const generationsHidden =
    generations.length -
    capActivityRows(generations, expanded.generations).visible.length;

  if (compact) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        {actions.length > 0 && (
          <Box>
            {sectionHeader(terms.versionTrades)}
            <VersionActivityTrades
              actions={actions}
              expanded={expanded.trades}
              hideTickerColumn
            />
            <ShowAllButton
              hiddenCount={expanded.trades ? 0 : tradesHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, trades: true }))
              }
            />
          </Box>
        )}
        {sales.length > 0 && (
          <Box>
            {sectionHeader(terms.versionSalesLots)}
            <VersionActivitySales sales={sales} expanded={expanded.sales} />
            <ShowAllButton
              hiddenCount={expanded.sales ? 0 : salesHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, sales: true }))
              }
            />
          </Box>
        )}
        {generations.length > 0 && (
          <Box>
            {sectionHeader(terms.versionGenerations)}
            <VersionActivityGenerations
              generations={generations}
              expanded={expanded.generations}
            />
            <ShowAllButton
              hiddenCount={expanded.generations ? 0 : generationsHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, generations: true }))
              }
            />
          </Box>
        )}
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{
          display: { xs: "none", sm: "flex" },
          flexDirection: { sm: "column", lg: "row" },
          columnGap: 2,
          rowGap: 3,
          alignItems: "stretch",
        }}
      >
        {desktopColumn(
          terms.versionTrades,
          <VersionActivityTrades
            actions={actions}
            expanded={expanded.trades}
          />,
          "trades",
          tradesHidden,
        )}
        {desktopColumn(
          terms.versionSalesLots,
          <VersionActivitySales sales={sales} expanded={expanded.sales} />,
          "sales",
          salesHidden,
        )}
        {desktopColumn(
          terms.versionGenerations,
          <VersionActivityGenerations
            generations={generations}
            expanded={expanded.generations}
          />,
          "generations",
          generationsHidden,
        )}
      </Box>
      <Box sx={{ display: { xs: "block", sm: "none" } }}>
        <Accordion
          defaultExpanded
          disableGutters
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <AccordionSummary expandIcon={<span aria-hidden>▾</span>}>
            <TermLabel hint={terms.versionTrades.hint}>
              {terms.versionTrades.label}
            </TermLabel>
          </AccordionSummary>
          <AccordionDetails>
            <VersionActivityTrades
              actions={actions}
              expanded={expanded.trades}
            />
            <ShowAllButton
              hiddenCount={expanded.trades ? 0 : tradesHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, trades: true }))
              }
            />
          </AccordionDetails>
        </Accordion>
        <Accordion
          disableGutters
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <AccordionSummary expandIcon={<span aria-hidden>▾</span>}>
            <TermLabel hint={terms.versionSalesLots.hint}>
              {terms.versionSalesLots.label}
            </TermLabel>
          </AccordionSummary>
          <AccordionDetails>
            <VersionActivitySales sales={sales} expanded={expanded.sales} />
            <ShowAllButton
              hiddenCount={expanded.sales ? 0 : salesHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, sales: true }))
              }
            />
          </AccordionDetails>
        </Accordion>
        <Accordion disableGutters elevation={0}>
          <AccordionSummary expandIcon={<span aria-hidden>▾</span>}>
            <TermLabel hint={terms.versionGenerations.hint}>
              {terms.versionGenerations.label}
            </TermLabel>
          </AccordionSummary>
          <AccordionDetails>
            <VersionActivityGenerations
              generations={generations}
              expanded={expanded.generations}
            />
            <ShowAllButton
              hiddenCount={expanded.generations ? 0 : generationsHidden}
              onClick={() =>
                setExpanded((current) => ({ ...current, generations: true }))
              }
            />
          </AccordionDetails>
        </Accordion>
      </Box>
    </>
  );
}
