import React from "react";
import { Link as RouterLink } from "react-router";
import { Box, Typography } from "@mui/material";
import { TermLabel } from "components/TermLabel";
import { FundActivity, PortfolioVersion } from "features/week/types";
import { terms } from "components/terms";
import { money, percent } from "components/week/format";
import { AllocationBar } from "./AllocationBar";
import { BasisFigures } from "./BasisFigures";
import { Figure, Tone } from "./Figure";
import { FigureRow } from "./FigureRow";
import { FundLink } from "./paths";
import { ValueRange } from "./valueHistory";
import { ValueChart } from "./ValueChart";

export { FigureRow };

export type Crumb = {
  to: string;
  label: string;
};

export function ScopeLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1.5 }}>
      {children}
    </Box>
  );
}

export function ScopeCrumbs({ links }: { links: Crumb[] }) {
  return (
    <Box sx={{ display: "flex", columnGap: 2 }}>
      {links.map((link) => (
        <RouterLink key={link.to} to={link.to}>
          {link.label}
        </RouterLink>
      ))}
    </Box>
  );
}

export function PortfolioName({ children }: { children: React.ReactNode }) {
  return <Typography variant="h6">{children}</Typography>;
}

export function ScopeTitle({ children }: { children: React.ReactNode }) {
  return <Typography variant="h5">{children}</Typography>;
}

export function UnavailableNote({ children }: { children: React.ReactNode }) {
  return <Typography variant="caption">{children}</Typography>;
}

export function AnnualizedReturn({
  filled,
  success,
  rate,
  held,
}: {
  filled: boolean;
  success: boolean;
  rate: string | null;
  held: string;
}) {
  if (!filled) {
    return null;
  }
  if (!success) {
    return (
      <UnavailableNote>
        {terms.annualizedReturn.label} is unavailable.
      </UnavailableNote>
    );
  }
  return (
    <Figure
      {...terms.annualizedReturn}
      marker="interest"
      value={rate == null ? "—" : percent(rate)}
      detail={rate == null ? "No shares held" : held}
    />
  );
}

export function MarketValueFigure({ value }: { value: string | null }) {
  if (value == null) {
    return null;
  }
  return (
    <Figure {...terms.marketValue} marker="positions" value={money(value)} />
  );
}

export function BrokerageHeldFigure({
  filled,
  success,
  quantity,
}: {
  filled: boolean;
  success: boolean;
  quantity: string;
}) {
  if (!filled) {
    return null;
  }
  if (!success) {
    return (
      <UnavailableNote>
        {terms.heldShares.label} is unavailable.
      </UnavailableNote>
    );
  }
  return (
    <Figure
      {...terms.heldShares}
      marker="held-brokerage"
      value={quantity}
      detail="Brokerage shares"
    />
  );
}

function toneOf(value: string): Tone {
  const amount = Number(value);
  if (amount > 0) {
    return "up";
  }
  if (amount < 0) {
    return "down";
  }
  return "flat";
}

export function ActivityFigures({ activity }: { activity: FundActivity }) {
  return (
    <>
      <Figure
        {...terms.purchases}
        marker="purchased"
        value={money(activity.purchased)}
      />
      <Figure
        {...terms.proceeds}
        marker="sales"
        value={money(activity.sale_amount)}
      />
      <Figure
        {...terms.netInvested}
        marker="basis"
        value={money(activity.net_cost_basis)}
      />
      <Figure
        {...terms.realizedGain}
        marker="sale-profit"
        tone={toneOf(activity.sale_profit)}
        value={money(activity.sale_profit)}
      />
      <Figure
        {...terms.saleYield}
        marker="sale-interest"
        value={
          activity.sale_interest == null ? "—" : percent(activity.sale_interest)
        }
        detail={activity.sale_interest == null ? "No sales" : "Closed sales"}
      />
      <Figure
        {...terms.dividends}
        marker="dividends"
        value={money(activity.dividend_revenue)}
      />
      <Figure
        {...terms.dividendReturn}
        marker="dividend-share"
        value={
          activity.dividend_cost_share == null
            ? "—"
            : percent(activity.dividend_cost_share)
        }
        detail={
          activity.dividend_cost_share == null
            ? "No net invested"
            : "Lifetime dividends"
        }
      />
      <Figure
        {...terms.totalProfit}
        marker="total-profit"
        tone={toneOf(activity.total_profit)}
        value={money(activity.total_profit)}
        detail="Realized gain and dividends"
      />
    </>
  );
}

export function HoldingSummary({
  before = null,
  value,
  afterValue = null,
  basis,
  filled,
  success,
  rate,
  held,
  brokerageHeld = null,
  activity = null,
  after = null,
  activityError = null,
  lifetimeBand = false,
}: {
  before?: React.ReactNode;
  value: string | null;
  afterValue?: React.ReactNode;
  basis: string | null | undefined;
  filled: boolean;
  success: boolean;
  rate: string | null;
  held: string;
  brokerageHeld?: React.ReactNode;
  activity?: FundActivity | null;
  after?: React.ReactNode;
  activityError?: string | null;
  /** Fund and ticker dashboards: always label the holding band; lifetime when loaded. */
  lifetimeBand?: boolean;
}) {
  const showLifetimeSection = Boolean(lifetimeBand || activity);
  const holdingRow = (
    <FigureRow>
      {before}
      <MarketValueFigure value={value} />
      {afterValue}
      <BasisFigures value={value} basis={basis} />
      {brokerageHeld}
      <AnnualizedReturn
        filled={filled}
        success={success}
        rate={rate}
        held={held}
      />
      {!showLifetimeSection ? after : null}
    </FigureRow>
  );
  if (!showLifetimeSection) {
    return (
      <>
        {holdingRow}
        {activityError && <UnavailableNote>{activityError}</UnavailableNote>}
      </>
    );
  }
  return (
    <Box sx={{ display: "flex", flexDirection: "column", rowGap: 1 }}>
      <Typography variant="subtitle2">
        <TermLabel hint={terms.holdingFiguresBand.hint}>
          {terms.holdingFiguresBand.label}
        </TermLabel>
      </Typography>
      {holdingRow}
      {activity && (
        <>
          <Typography variant="subtitle2">
            <TermLabel hint={terms.lifetimeFiguresBand.hint}>
              {terms.lifetimeFiguresBand.label}
            </TermLabel>
          </Typography>
          <FigureRow>
            <ActivityFigures activity={activity} />
            {after}
          </FigureRow>
        </>
      )}
      {!activity && activityError && (
        <>
          <Typography variant="subtitle2">
            <TermLabel hint={terms.lifetimeFiguresBand.hint}>
              {terms.lifetimeFiguresBand.label}
            </TermLabel>
          </Typography>
          <UnavailableNote>{activityError}</UnavailableNote>
        </>
      )}
    </Box>
  );
}

export function HoldingPage({
  crumbs,
  portfolioName,
  status,
  title,
  summary,
  brokerageActivity = null,
  charts,
}: {
  crumbs: Crumb[];
  portfolioName?: string;
  status: string | null;
  title: string;
  summary: React.ReactNode;
  brokerageActivity?: React.ReactNode;
  charts: React.ReactNode;
}) {
  return (
    <ScopeLayout>
      <ScopeCrumbs links={crumbs} />
      {portfolioName && <PortfolioName>{portfolioName}</PortfolioName>}
      {status ? (
        <Typography>{status}</Typography>
      ) : (
        <>
          <ScopeTitle>{title}</ScopeTitle>
          {summary}
          {brokerageActivity}
          {charts}
        </>
      )}
    </ScopeLayout>
  );
}

export function ScopeCharts({
  versions,
  loading,
  links = [],
  fundId = null,
  fundName = null,
  tickerSymbol = null,
  allocation = true,
  today,
  range,
  rangeHref,
}: {
  versions: PortfolioVersion[];
  loading?: boolean;
  links?: FundLink[];
  fundId?: string | null;
  fundName?: string | null;
  tickerSymbol?: string | null;
  allocation?: boolean;
  today?: string;
  range?: ValueRange;
  rangeHref?: (range: ValueRange) => string;
}) {
  return (
    <>
      {allocation && (
        <AllocationBar
          versions={versions}
          today={today}
          fundId={fundId}
          fundLinks={links}
        />
      )}
      <ValueChart
        versions={versions}
        loading={loading}
        today={today}
        fundId={fundId}
        fundName={fundName}
        fundLinks={links}
        tickerSymbol={tickerSymbol}
        range={range}
        rangeHref={rangeHref}
      />
    </>
  );
}
