import React from "react";
import { Box, Checkbox, Typography } from "@mui/material";
import { ShoppingListItem } from "features/week/types";
import { money } from "components/week/format";
import { terms } from "components/terms";
import { TradeWindowBadge } from "components/version/TradeWindowBadge";
import {
  allocationShowsTradeWindowBadge,
  tradeWindowBadgeModel,
} from "components/version/tradeWindowWarning";
import {
  formatHeldQuantity,
  fundNames,
  shareActionLabel,
} from "./shoppingListView";

export type Props = {
  item: ShoppingListItem;
  tradeWindowDays: number;
  disabled?: boolean;
  onToggle: (checked: boolean) => void;
};

function sideTone(side: ShoppingListItem["side"]) {
  return side === "SELL" ? "primary.main" : "secondary.main";
}

export const ShoppingListRow: React.FC<Props> = ({
  item,
  tradeWindowDays,
  disabled = false,
  onToggle,
}) => {
  const funds = fundNames(item);
  const tradeWindow = {
    trade_window_as_of: item.trade_window_as_of,
    trade_window_days: tradeWindowDays,
  };
  const tradeWindowBadge = allocationShowsTradeWindowBadge(item, tradeWindow)
    ? tradeWindowBadgeModel(item, tradeWindow, terms.tradeWindowBadge)
    : null;
  return (
    <Box
      data-shopping-item={`${item.ticker}:${item.side}`}
      data-checked={item.checked ? "true" : "false"}
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "44px minmax(0, 1fr)",
          md: "44px minmax(140px, 1.1fr) minmax(120px, 0.8fr) minmax(0, 1.6fr)",
        },
        columnGap: 1.5,
        rowGap: 1,
        alignItems: { xs: "start", md: "center" },
        py: 1.5,
        px: { xs: 1, md: 0 },
        borderTop: 1,
        borderColor: "divider",
        borderRadius: { xs: 2, md: 0 },
        bgcolor: { xs: "grey.50", md: "transparent" },
        opacity: item.checked ? 0.55 : 1,
      }}
    >
      <Box
        sx={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: 44,
          minHeight: 44,
        }}
      >
        <Checkbox
          checked={item.checked}
          disabled={disabled}
          onChange={(_event, checked) => onToggle(checked)}
          slotProps={{
            input: {
              "aria-label": `${shareActionLabel(item.side, item.shares)} ${item.ticker}`,
            },
          }}
        />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            columnGap: 1,
            rowGap: 0.5,
            flexWrap: "wrap",
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              textDecoration: item.checked ? "line-through" : "none",
            }}
          >
            {item.ticker}
          </Typography>
          <Typography
            variant="caption"
            data-side={item.side}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              px: 1,
              py: 0.25,
              border: 1,
              borderColor: sideTone(item.side),
              borderRadius: 999,
              color: sideTone(item.side),
              fontWeight: 700,
            }}
          >
            {item.side}
          </Typography>
          {item.close_out && (
            <Typography
              variant="caption"
              data-close-out="true"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                px: 1,
                py: 0.25,
                border: 1,
                borderColor: "text.secondary",
                borderRadius: 999,
                color: "text.secondary",
                fontWeight: 700,
              }}
            >
              Close out
            </Typography>
          )}
          {tradeWindowBadge && (
            <TradeWindowBadge badge={tradeWindowBadge} />
          )}
        </Box>
        <Typography
          variant="body2"
          sx={{
            textDecoration: item.checked ? "line-through" : "none",
          }}
        >
          {shareActionLabel(item.side, item.shares)}
        </Typography>
      </Box>
      <Typography
        variant="subtitle1"
        sx={{
          fontWeight: 700,
          gridColumn: { xs: "2", md: "auto" },
          textDecoration: item.checked ? "line-through" : "none",
        }}
      >
        {money(item.estimated_amount)}
      </Typography>
      <Box
        sx={{
          minWidth: 0,
          gridColumn: { xs: "2", md: "auto" },
          display: "flex",
          flexDirection: "column",
          rowGap: 0.25,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Price {money(item.current_price)} · Held{" "}
          {formatHeldQuantity(item.held_quantity)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Target {money(item.target_budget)} · Now {money(item.current_value)} ·
          Gap {money(item.budget_delta)}
        </Typography>
        {funds && (
          <Typography variant="caption" color="text.secondary">
            {item.funds.length > 1 ? `Funds ${funds}` : funds}
          </Typography>
        )}
      </Box>
    </Box>
  );
};
