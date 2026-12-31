import React from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Typography,
} from "@mui/material";
import {
  HoldingAccountPositionAction,
  HoldingAccountPositionAvailableLot,
  HoldingAccountPositionGeneration,
  HoldingAccountPositionSale,
} from "features/holdings/types";
import { terms } from "components/terms";
import { TermLabel } from "components/TermLabel";
import { money } from "components/week/format";
import {
  capActivityRows,
  tradeActionLabel,
} from "components/version/versionActivityView";

const TRADES_GRID_SM =
  "72px minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr)";

const SALES_GRID_SM =
  "minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.45fr) minmax(72px, 0.45fr) minmax(72px, 0.45fr) minmax(72px, 0.55fr)";

const GENERATIONS_GRID_SM =
  "minmax(72px, 0.5fr) minmax(72px, 0.45fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr)";

const LOTS_GRID_SM =
  "72px minmax(72px, 0.5fr) minmax(72px, 0.5fr) minmax(72px, 0.5fr)";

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

function tradeTone(action: HoldingAccountPositionAction["action"]) {
  return action === "buy" ? "secondary.main" : "primary.main";
}

function gainTone(value: string): "up" | "down" | "flat" {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed === 0) {
    return "flat";
  }
  return parsed > 0 ? "up" : "down";
}

function notional(quantity: string, price: string): string {
  const q = Number(quantity);
  const p = Number(price);
  if (Number.isNaN(q) || Number.isNaN(p)) {
    return "—";
  }
  return money(String(q * p));
}

export function PositionLedgerTrades({
  actions,
  expanded,
  onShowAll,
}: {
  actions: HoldingAccountPositionAction[];
  expanded: boolean;
  onShowAll?: () => void;
}) {
  const { visible, hiddenCount } = capActivityRows(actions, expanded);
  if (actions.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No synced trades.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionTrades.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: 440 } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={TRADES_GRID_SM}
            columns={[
              terms.tradeDate,
              terms.tradeType,
              terms.quantity,
              terms.remainingQuantity,
              terms.price,
              terms.amount,
            ]}
          />
          {visible.map((row) => (
            <Box
              key={row.id}
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: TRADES_GRID_SM,
                },
                columnGap: 1.5,
                rowGap: 0.5,
                py: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.tradeDate.label} />
                {row.purchased_on}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: tradeTone(row.action),
                  ...activityGridCellSx,
                }}
              >
                <ActivityStackedLabel
                  label={terms.tradeType.label}
                  color="text.primary"
                />
                {tradeActionLabel(row.action)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.quantity.label} />
                {row.quantity}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.remainingQuantity.label} />
                {row.remaining_quantity ?? "—"}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.price.label} />
                {money(row.price)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.amount.label} />
                {notional(row.quantity, row.price)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && onShowAll ? (
        <Button
          size="small"
          onClick={onShowAll}
          sx={{ minHeight: 44, mt: 0.5 }}
        >
          Show all ({hiddenCount} more)
        </Button>
      ) : null}
    </Box>
  );
}

export function PositionLedgerSales({
  sales,
  expanded,
  onShowAll,
}: {
  sales: HoldingAccountPositionSale[];
  expanded: boolean;
  onShowAll?: () => void;
}) {
  const { visible, hiddenCount } = capActivityRows(sales, expanded);
  if (sales.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No FIFO sale lots.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionSalesLots.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: 520 } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={SALES_GRID_SM}
            columns={[
              terms.purchaseDate,
              terms.purchasePrice,
              terms.saleDate,
              terms.price,
              terms.quantity,
              terms.realizedGain,
            ]}
          />
          {visible.map((row) => (
            <Box
              key={row.id}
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
                <ActivityStackedLabel label={terms.purchaseDate.label} />
                {row.purchase_date}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.purchasePrice.label} />
                {money(row.purchase_price)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.saleDate.label} />
                {row.sale_date}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.price.label} />
                {money(row.sale_price)}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.quantity.label} />
                {row.quantity}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  color:
                    gainTone(row.profit) === "up"
                      ? "secondary.main"
                      : gainTone(row.profit) === "down"
                        ? "primary.main"
                        : "text.primary",
                  ...activityGridCellSx,
                }}
              >
                <ActivityStackedLabel
                  label={terms.realizedGain.label}
                  color="text.primary"
                />
                {money(row.profit)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && onShowAll ? (
        <Button
          size="small"
          onClick={onShowAll}
          sx={{ minHeight: 44, mt: 0.5 }}
        >
          Show all ({hiddenCount} more)
        </Button>
      ) : null}
    </Box>
  );
}

export function PositionLedgerGenerations({
  generations,
  expanded,
  onShowAll,
}: {
  generations: HoldingAccountPositionGeneration[];
  expanded: boolean;
  onShowAll?: () => void;
}) {
  const { visible, hiddenCount } = capActivityRows(generations, expanded);
  if (generations.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No cash generations.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.versionGenerations.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: 440 } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={GENERATIONS_GRID_SM}
            columns={[
              terms.tradeDate,
              terms.generationEvent,
              terms.amount,
              terms.generationCostBasis,
            ]}
          />
          {visible.map((row) => (
            <Box
              key={row.id}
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
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.generationCostBasis.label} />
                {money(row.cost_basis)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && onShowAll ? (
        <Button
          size="small"
          onClick={onShowAll}
          sx={{ minHeight: 44, mt: 0.5 }}
        >
          Show all ({hiddenCount} more)
        </Button>
      ) : null}
    </Box>
  );
}

export function PositionLedgerAvailableLots({
  lots,
  expanded,
  onShowAll,
}: {
  lots: HoldingAccountPositionAvailableLot[];
  expanded: boolean;
  onShowAll?: () => void;
}) {
  const { visible, hiddenCount } = capActivityRows(lots, expanded);
  if (lots.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No open buy lots.
      </Typography>
    );
  }
  return (
    <Box>
      <Box
        sx={activityTableScrollSx}
        aria-label={`${terms.availableLots.label} table`}
      >
        <Box sx={{ minWidth: { xs: 0, sm: 400 } }}>
          <ActivityDesktopHeader
            gridTemplateColumns={LOTS_GRID_SM}
            columns={[
              terms.tradeDate,
              terms.quantity,
              terms.remainingQuantity,
              terms.price,
            ]}
          />
          {visible.map((row) => (
            <Box
              key={row.id}
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: LOTS_GRID_SM,
                },
                columnGap: 1.5,
                rowGap: 0.5,
                py: 1,
                borderTop: 1,
                borderColor: "divider",
              }}
            >
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.tradeDate.label} />
                {row.purchased_on}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.quantity.label} />
                {row.quantity}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.remainingQuantity.label} />
                {row.remaining_quantity}
              </Typography>
              <Typography variant="body2" sx={activityGridCellSx}>
                <ActivityStackedLabel label={terms.price.label} />
                {money(row.price)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      {hiddenCount > 0 && !expanded && onShowAll ? (
        <Button
          size="small"
          onClick={onShowAll}
          sx={{ minHeight: 44, mt: 0.5 }}
        >
          Show all ({hiddenCount} more)
        </Button>
      ) : null}
    </Box>
  );
}

type ExpandState = {
  trades: boolean;
  sales: boolean;
  generations: boolean;
  lots: boolean;
};

export function PositionLedgerSections({
  actions,
  sales,
  generations,
  availableLots,
}: {
  actions: HoldingAccountPositionAction[];
  sales: HoldingAccountPositionSale[];
  generations: HoldingAccountPositionGeneration[];
  availableLots: HoldingAccountPositionAvailableLot[];
}) {
  const [expanded, setExpanded] = React.useState<ExpandState>({
    trades: false,
    sales: false,
    generations: false,
    lots: false,
  });

  const section = (
    key: keyof ExpandState,
    title: { label: string; hint: string },
    body: React.ReactNode,
  ) => (
    <Accordion
      disableGutters
      elevation={0}
      sx={{
        border: 1,
        borderColor: "divider",
        "&:before": { display: "none" },
      }}
    >
      <AccordionSummary expandIcon={<span aria-hidden>▾</span>}>
        <TermLabel hint={title.hint}>
          <Typography component="span" variant="subtitle2">
            {title.label}
          </Typography>
        </TermLabel>
      </AccordionSummary>
      <AccordionDetails>{body}</AccordionDetails>
    </Accordion>
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1 }}>
      {section(
        "trades",
        terms.versionTrades,
        <PositionLedgerTrades
          actions={actions}
          expanded={expanded.trades}
          onShowAll={() => setExpanded((state) => ({ ...state, trades: true }))}
        />,
      )}
      {section(
        "sales",
        terms.versionSalesLots,
        <PositionLedgerSales
          sales={sales}
          expanded={expanded.sales}
          onShowAll={() => setExpanded((state) => ({ ...state, sales: true }))}
        />,
      )}
      {section(
        "generations",
        terms.versionGenerations,
        <PositionLedgerGenerations
          generations={generations}
          expanded={expanded.generations}
          onShowAll={() =>
            setExpanded((state) => ({ ...state, generations: true }))
          }
        />,
      )}
      {section(
        "lots",
        terms.availableLots,
        <PositionLedgerAvailableLots
          lots={availableLots}
          expanded={expanded.lots}
          onShowAll={() => setExpanded((state) => ({ ...state, lots: true }))}
        />,
      )}
    </Box>
  );
}
