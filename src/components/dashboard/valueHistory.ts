import dayjs from "dayjs";
import {
  PortfolioVersion,
  VersionAllocation,
  VersionFund,
} from "features/week/types";
import { formatBrokerageHeldQuantity } from "features/week/brokerageHeld";
import { money, percent } from "components/week/format";

export const VALUE_RANGES = [
  "1m",
  "3m",
  "ytd",
  "1y",
  "2y",
  "5y",
  "all",
] as const;

export type ValueRange = (typeof VALUE_RANGES)[number];

export type FundValue = {
  id: string;
  name: string;
  value: number;
  /** Fund allocation units when this row is a ticker holding. */
  fundShares?: number;
  holdings?: FundValue[];
};

export type ValuePoint = {
  date: string;
  total: number;
  funds: FundValue[];
  cash: number;
};

const CASH_ID = "cash";

export function cashSeriesId() {
  return CASH_ID;
}

function amount(value: string | number | null | undefined): number | null {
  if (value == null || value === "") {
    return null;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function day(value: string) {
  return value.slice(0, 10);
}

function allocationValue(
  allocation: VersionAllocation,
  field: "start_value" | "end_value" | "position_value",
): FundValue | null {
  const value = amount(allocation[field]);
  if (value == null || !allocation.ticker_symbol) {
    return null;
  }
  return {
    id: `ticker:${allocation.ticker_symbol}`,
    name: allocation.ticker_symbol,
    value,
    fundShares: allocation.shares,
  };
}

function fundValue(
  fund: VersionFund,
  field: "start_value" | "end_value" | "position_value",
): FundValue | null {
  const value = amount(fund[field]);
  if (value == null) {
    return null;
  }
  const holdings = (fund.allocations ?? [])
    .map((allocation) => allocationValue(allocation, field))
    .filter((holding): holding is FundValue => holding != null);
  return { id: fund.fund, name: fund.fund_name, value, holdings };
}

type Snapshot = ValuePoint & { priority: number };

function snapshot(
  date: string | null,
  priority: number,
  funds: Array<FundValue | null>,
  positions: number | null,
  cash: number | null,
): Snapshot | null {
  if (!date) {
    return null;
  }
  const recorded = funds.filter((fund): fund is FundValue => fund != null);
  const fundTotal = recorded.reduce((sum, fund) => sum + fund.value, 0);
  const positionValue = positions ?? (recorded.length > 0 ? fundTotal : null);
  if (positionValue == null && cash == null) {
    return null;
  }
  return {
    date: day(date),
    priority,
    total: (positionValue ?? 0) + (cash ?? 0),
    funds: recorded,
    cash: cash ?? 0,
  };
}

function snapshots(version: PortfolioVersion, today: string): Snapshot[] {
  const funds = version.fund_versions ?? [];
  const points = [
    snapshot(
      version.started_at,
      1,
      funds.map((fund) => fundValue(fund, "start_value")),
      amount(version.start_value),
      amount(version.start_cash),
    ),
    snapshot(
      version.ended_at,
      0,
      funds.map((fund) => fundValue(fund, "end_value")),
      amount(version.end_value),
      amount(version.end_cash),
    ),
  ];
  if (version.active) {
    points.push(
      snapshot(
        today,
        2,
        funds.map((fund) => fundValue(fund, "position_value")),
        amount(version.current_value),
        amount(version.current_cash),
      ),
    );
  }
  return points.filter((point): point is Snapshot => point != null);
}

function collapse(points: Snapshot[]): ValuePoint[] {
  const ordered = [...points].sort((left, right) => {
    const byDate = left.date.localeCompare(right.date);
    return byDate === 0 ? left.priority - right.priority : byDate;
  });
  const byDate = new Map<string, ValuePoint>();
  for (const point of ordered) {
    byDate.set(point.date, {
      date: point.date,
      total: point.total,
      funds: point.funds,
      cash: point.cash,
    });
  }
  return [...byDate.values()];
}

export function portfolioValuePoints(
  versions: PortfolioVersion[],
  range: ValueRange,
  today: string,
): ValuePoint[] {
  const points = collapse(
    versions.flatMap((version) => snapshots(version, today)),
  );
  const start = windowStart(range, today);
  if (!start) {
    return points;
  }
  const inside = points.filter((point) => point.date >= start);
  const previous = points.filter((point) => point.date < start).at(-1);
  if (inside.length === 0) {
    return [];
  }
  if (!previous || inside[0].date === start) {
    return inside;
  }
  return [{ ...previous, date: start }, ...inside];
}

function windowStart(range: ValueRange, today: string): string | null {
  if (range === "all") {
    return null;
  }
  const date = dayjs(today);
  if (range === "1m") {
    return date.subtract(1, "month").format("YYYY-MM-DD");
  }
  if (range === "3m") {
    return date.subtract(3, "month").format("YYYY-MM-DD");
  }
  if (range === "ytd") {
    return date.startOf("year").format("YYYY-MM-DD");
  }
  if (range === "1y") {
    return date.subtract(1, "year").format("YYYY-MM-DD");
  }
  if (range === "2y") {
    return date.subtract(2, "year").format("YYYY-MM-DD");
  }
  return date.subtract(5, "year").format("YYYY-MM-DD");
}

export function weeksInRange<T extends { date: string }>(
  weeks: T[],
  range: ValueRange,
  today: string,
): T[] {
  const start = windowStart(range, today);
  if (!start) {
    return weeks;
  }
  return weeks.filter((week) => week.date.slice(0, 10) >= start);
}

export function fundSeries(points: ValuePoint[], fundId: string): ValuePoint[] {
  const stacked = points.some((point) => {
    const fund = point.funds.find((item) => item.id === fundId);
    return (fund?.holdings?.length ?? 0) > 0;
  });
  return points.map((point) => {
    const fund = point.funds.find((item) => item.id === fundId);
    const alone = fund ? [{ ...fund, holdings: undefined }] : [];
    return {
      date: point.date,
      total: fund ? fund.value : 0,
      funds: stacked ? (fund?.holdings ?? []) : alone,
      cash: 0,
    };
  });
}

export function tickerSeries(
  points: ValuePoint[],
  fundId: string,
  symbol: string,
): ValuePoint[] {
  const id = `ticker:${symbol}`;
  return fundSeries(points, fundId).map((point) => {
    const ticker = point.funds.find((item) => item.id === id);
    return {
      date: point.date,
      total: ticker ? ticker.value : 0,
      funds: ticker ? [{ ...ticker, holdings: undefined }] : [],
      cash: 0,
    };
  });
}

export function tickerChoices(
  points: ValuePoint[],
  fundId: string,
): Array<{ id: string; name: string }> {
  const names = new Map<string, string>();
  for (const point of fundSeries(points, fundId)) {
    for (const ticker of point.funds) {
      if (!ticker.id.startsWith("ticker:")) {
        continue;
      }
      names.set(ticker.id, ticker.name);
    }
  }
  return [...names.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function tickerPositionValue(
  versions: PortfolioVersion[],
  fundId: string,
  symbol: string,
): string | null {
  const active = versions.find((version) => version.active);
  const fund = active?.fund_versions.find((item) => item.fund === fundId);
  const allocation = fund?.allocations?.find(
    (item) => item.ticker_symbol === symbol,
  );
  if (!allocation || allocation.position_value === "") {
    return null;
  }
  return allocation.position_value;
}

function activeTickerAllocation(
  versions: PortfolioVersion[],
  fundId: string,
  symbol: string,
): VersionAllocation | undefined {
  const active = versions.find((version) => version.active);
  const fund = active?.fund_versions?.find((item) => item.fund === fundId);
  return fund?.allocations?.find((item) => item.ticker_symbol === symbol);
}

/** Formatted brokerage held from nested allocation when the API sends `position_shares`. */
export function tickerNestedBrokerageHeld(
  versions: PortfolioVersion[],
  fundId: string,
  symbol: string,
): string | undefined {
  const allocation = activeTickerAllocation(versions, fundId, symbol);
  if (!allocation || allocation.position_shares === undefined) {
    return undefined;
  }
  return formatBrokerageHeldQuantity(allocation.position_shares);
}

export type ValueGap = {
  basis: number;
  delta: number;
  share: number | null;
};

export function valueGap(
  value: string | null | undefined,
  basis: string | null | undefined,
): ValueGap | null {
  if (value == null || value === "" || basis == null || basis === "") {
    return null;
  }
  const current = Number(value);
  const cost = Number(basis);
  if (Number.isNaN(current) || Number.isNaN(cost)) {
    return null;
  }
  return {
    basis: cost,
    delta: current - cost,
    share: cost === 0 ? null : (current - cost) / cost,
  };
}

export function fundCostBasis(
  versions: PortfolioVersion[],
  fundId: string,
): string | null {
  const active = versions.find((version) => version.active);
  const fund = active?.fund_versions.find((item) => item.fund === fundId);
  if (!fund || fund.cost_basis == null || fund.cost_basis === "") {
    return null;
  }
  return fund.cost_basis;
}

export function tickerCostBasis(
  versions: PortfolioVersion[],
  fundId: string,
  symbol: string,
): string | null {
  const active = versions.find((version) => version.active);
  const fund = active?.fund_versions.find((item) => item.fund === fundId);
  const allocation = fund?.allocations?.find(
    (item) => item.ticker_symbol === symbol,
  );
  if (
    !allocation ||
    allocation.cost_basis == null ||
    allocation.cost_basis === ""
  ) {
    return null;
  }
  return allocation.cost_basis;
}

export function fundPositionValue(
  versions: PortfolioVersion[],
  fundId: string,
): string | null {
  const active = versions.find((version) => version.active);
  const fund = active?.fund_versions.find((item) => item.fund === fundId);
  if (!fund || fund.position_value === "") {
    return null;
  }
  return fund?.position_value ?? null;
}

export function fundChoices(
  points: ValuePoint[],
): Array<{ id: string; name: string }> {
  const names = new Map<string, string>();
  for (const point of points) {
    for (const fund of point.funds) {
      names.set(fund.id, fund.name);
    }
  }
  return [...names.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function spacedLabelIndexes(xs: number[], minGap: number): number[] {
  if (xs.length === 0) {
    return [];
  }
  if (xs.length === 1) {
    return [0];
  }
  const last = xs.length - 1;
  const chosen = [0];
  for (let index = 1; index < last; index += 1) {
    const previous = xs[chosen[chosen.length - 1]];
    if (xs[index] - previous >= minGap && xs[last] - xs[index] >= minGap) {
      chosen.push(index);
    }
  }
  if (xs[last] - xs[0] < minGap) {
    return [last];
  }
  chosen.push(last);
  return chosen;
}

export type MixSlice = {
  id: string;
  name: string;
  value: number;
  share: number;
  index: number;
  fundShares?: number;
};

export type RangeChange = {
  direction: "up" | "down" | "flat";
  amount: number;
  share: number | null;
};

export function rangeChange(points: ValuePoint[]): RangeChange | null {
  if (points.length < 2) {
    return null;
  }
  const change = points[points.length - 1].total - points[0].total;
  const direction = change > 0 ? "up" : change < 0 ? "down" : "flat";
  const share =
    points[0].total !== 0 ? Math.abs(change) / Math.abs(points[0].total) : null;
  return { direction, amount: Math.abs(change), share };
}

export function rangeChangeLabel(points: ValuePoint[]): string | null {
  const change = rangeChange(points);
  if (!change) {
    return null;
  }
  const amount = money(change.amount);
  const rate = change.share == null ? "" : ` (${percent(change.share)})`;
  const word =
    change.direction === "up"
      ? "Up"
      : change.direction === "down"
        ? "Down"
        : "Flat";
  return `${word} ${amount}${rate} in this range`;
}

export type Drawdown = {
  peak: number;
  off: number;
  share: number | null;
};

export function drawdown(points: ValuePoint[]): Drawdown | null {
  if (points.length === 0) {
    return null;
  }
  const peak = Math.max(...points.map((point) => point.total));
  const off = peak - points[points.length - 1].total;
  if (off <= 0.005) {
    return { peak, off: 0, share: 0 };
  }
  return { peak, off, share: peak !== 0 ? off / peak : null };
}

export function drawdownLabel(points: ValuePoint[]): string | null {
  const high = drawdown(points);
  if (!high) {
    return null;
  }
  if (high.off === 0) {
    return `At the high of ${money(high.peak)}`;
  }
  return `Off the high by ${money(high.off)}${high.share == null ? "" : ` (${percent(high.share)})`}`;
}

export type Contribution = {
  id: string;
  name: string;
  index: number;
  change: number;
};

export function contributions(points: ValuePoint[]): Contribution[] {
  if (points.length < 2) {
    return [];
  }
  const last = points.length - 1;
  return valueLayers(points)
    .map((layer, index) => ({
      id: layer.id,
      name: layer.name,
      index,
      change: layer.amounts[last] - layer.amounts[0],
    }))
    .filter((row) => Math.abs(row.change) > 0.005)
    .sort(
      (left, right) =>
        Math.abs(right.change) - Math.abs(left.change) ||
        left.name.localeCompare(right.name),
    );
}

export function contributionLines(points: ValuePoint[]): string[] {
  return contributions(points).map(
    (row) => `${row.name} ${row.change > 0 ? "+" : ""}${money(row.change)}`,
  );
}

export function currentMix(points: ValuePoint[]): MixSlice[] {
  const latest = points.at(-1);
  if (!latest || latest.total === 0) {
    return [];
  }
  return valueLayers([latest])
    .map((layer, index) => {
      const row = latest.funds.find((item) => item.id === layer.id);
      return {
        id: layer.id,
        name: layer.name,
        value: layer.amounts[0],
        share: layer.amounts[0] / latest.total,
        index,
        fundShares: row?.fundShares,
      };
    })
    .filter((slice) => Math.abs(slice.value) > 0.005);
}

export type ValueLayer = {
  id: string;
  name: string;
  amounts: number[];
};

export function valueLayers(points: ValuePoint[]): ValueLayer[] {
  const names = new Map<string, string>();
  for (const point of points) {
    for (const fund of point.funds) {
      names.set(fund.id, fund.name);
    }
  }
  const funds = [...names.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
  const layers: ValueLayer[] = funds.map((fund) => ({
    id: fund.id,
    name: fund.name,
    amounts: points.map(
      (point) => point.funds.find((item) => item.id === fund.id)?.value ?? 0,
    ),
  }));
  if (points.some((point) => point.cash !== 0)) {
    layers.push({
      id: CASH_ID,
      name: "Cash",
      amounts: points.map((point) => point.cash),
    });
  }
  const remainder = points.map((point, index) => {
    const stacked = layers.reduce(
      (sum, layer) => sum + layer.amounts[index],
      0,
    );
    return point.total - stacked;
  });
  if (remainder.some((value) => Math.abs(value) > 0.005)) {
    layers.push({ id: "other", name: "Other", amounts: remainder });
  }
  return layers;
}

export type BandPoint = {
  x: number;
  x0: number;
  x1: number;
  top: number;
  bottom: number;
  date: string;
  value: number;
};

export type HoveredBand = {
  id: string;
  date: string;
  value: number;
  x: number;
  y: number;
};

function bandPointAt(points: BandPoint[], x: number): BandPoint | null {
  if (points.length === 0) {
    return null;
  }
  if (points.length === 1) {
    const point = points[0];
    return x >= point.x0 && x <= point.x1 ? point : null;
  }
  const clamped = Math.min(
    Math.max(x, points[0].x),
    points[points.length - 1].x,
  );
  let nearest: BandPoint | null = null;
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const left = Math.min(start.x, end.x);
    const right = Math.max(start.x, end.x);
    if (clamped < left || clamped > right) {
      continue;
    }
    const span =
      start.x === end.x ? 0 : (clamped - start.x) / (end.x - start.x);
    const closer =
      Math.abs(start.x - clamped) <= Math.abs(end.x - clamped) ? start : end;
    nearest = {
      ...closer,
      top: start.top + span * (end.top - start.top),
      bottom: start.bottom + span * (end.bottom - start.bottom),
    };
  }
  return nearest;
}

export function bandAt(
  bands: Array<{ id: string; points: BandPoint[] }>,
  pointer: { x: number; y: number },
): HoveredBand | null {
  for (let index = bands.length - 1; index >= 0; index -= 1) {
    const point = bandPointAt(bands[index].points, pointer.x);
    if (!point) {
      continue;
    }
    const upper = Math.min(point.top, point.bottom);
    const lower = Math.max(point.top, point.bottom);
    if (upper === lower || pointer.y < upper || pointer.y > lower) {
      continue;
    }
    return {
      id: bands[index].id,
      date: point.date,
      value: point.value,
      x: point.x,
      y: (point.top + point.bottom) / 2,
    };
  }
  return null;
}
