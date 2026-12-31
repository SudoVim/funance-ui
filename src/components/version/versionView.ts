import {
  FundVersion,
  PortfolioVersion,
  VersionFund,
} from "features/week/types";

export const FUND_ACTIONS = [
  "FLOAT",
  "HOLD",
  "ADD",
  "HOLD_AND_ADD",
  "REMOVE",
  "HOLD_AND_REMOVE",
] as const;

export type VersionFundRow = VersionFund & {
  confidence_percentage?: string | null;
  previous_confidence_percentage?: string | null;
  suggested_portfolio_change_percent?: string | null;
  suggested_portfolio_change_value?: string | null;
  allocationActions?: Array<{
    version_action?: string | null;
    modify_shares?: number;
    shares?: number;
  }>;
};

export type ActionTone = "add" | "remove" | "flat";

export function actionTone(action: string | null | undefined): ActionTone {
  if (action === "ADD" || action === "HOLD_AND_ADD") {
    return "add";
  }
  if (action === "REMOVE" || action === "HOLD_AND_REMOVE") {
    return "remove";
  }
  return "flat";
}

export function actionUsesShares(action: string | null | undefined): boolean {
  return actionTone(action) !== "flat";
}

export function actionLabel(
  action: string | null | undefined,
  shares: number | null | undefined,
): string {
  const name = action?.trim() || "—";
  if (!actionUsesShares(action) || shares == null) {
    return name;
  }
  return `${name} · ${shares} ${shares === 1 ? "share" : "shares"}`;
}

function allocationShareTone(action: string | null | undefined): ActionTone {
  if (action === "BUY") {
    return "add";
  }
  if (action === "SELL_REMOVE_SHARES") {
    return "remove";
  }
  return "flat";
}

export function holdIndividualPill(
  action: string | null | undefined,
  allocations: Array<{ version_action?: string | null }> | undefined,
): { label: string; tone: ActionTone } | null {
  if (action !== "HOLD") {
    return null;
  }
  let add = false;
  let remove = false;
  for (const allocation of allocations ?? []) {
    const tone = allocationShareTone(allocation.version_action);
    if (tone === "add") {
      add = true;
    }
    if (tone === "remove") {
      remove = true;
    }
  }
  if (add && remove) {
    return { label: "adjust mixed", tone: "flat" };
  }
  if (add) {
    return { label: "add individual", tone: "add" };
  }
  if (remove) {
    return { label: "remove individual", tone: "remove" };
  }
  return null;
}

export function fundActionPill(fund: VersionFundRow): {
  label: string;
  tone: ActionTone;
} {
  const individual = holdIndividualPill(
    fund.version_action,
    fund.allocationActions ?? fund.allocations,
  );
  if (individual) {
    return individual;
  }
  return {
    label: actionLabel(fund.version_action, fund.modify_shares),
    tone: actionTone(fund.version_action),
  };
}

export function versionCommitted(
  version: Pick<PortfolioVersion, "committed_at">,
): boolean {
  return version.committed_at != null && version.committed_at !== "";
}

export function versionPlanningEditable(
  version: Pick<PortfolioVersion, "active" | "committed_at">,
): boolean {
  return version.active && !versionCommitted(version);
}

export function calendarDay(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return value.slice(0, 10);
}

export function versionCash(version: PortfolioVersion): string | null {
  if (version.active) {
    return version.current_cash;
  }
  return version.end_cash;
}

export function versionMarketValue(version: PortfolioVersion): string | null {
  if (version.active) {
    return version.current_value;
  }
  return version.end_value;
}

export function versionTotal(
  cash: string | null,
  market: string | null,
): number | null {
  if (cash == null || market == null || cash === "" || market === "") {
    return null;
  }
  const total = Number(cash) + Number(market);
  return Number.isNaN(total) ? null : total;
}

export function startTotal(version: PortfolioVersion): number | null {
  return versionTotal(version.start_cash, version.start_value);
}

export function fundCurrentValue(
  version: PortfolioVersion,
  fund: Pick<VersionFund, "position_value" | "end_value">,
): string | null {
  if (version.active) {
    return fund.position_value ?? null;
  }
  return fund.end_value ?? null;
}

export function fundChangeMagnitude(
  version: PortfolioVersion,
  fund: Pick<VersionFund, "position_value" | "end_value" | "start_value">,
): number {
  const delta = moneyDelta(fundCurrentValue(version, fund), fund.start_value);
  return delta == null ? 0 : Math.abs(delta);
}

export function sortFundsByChange(
  version: PortfolioVersion,
  funds: VersionFundRow[],
): VersionFundRow[] {
  return [...funds].sort((left, right) => {
    const byChange =
      fundChangeMagnitude(version, right) - fundChangeMagnitude(version, left);
    if (byChange !== 0) {
      return byChange;
    }
    return left.fund_name.localeCompare(right.fund_name);
  });
}

export function moneyDelta(
  current: string | number | null | undefined,
  start: string | number | null | undefined,
): number | null {
  if (current == null || start == null || current === "" || start === "") {
    return null;
  }
  const delta = Number(current) - Number(start);
  return Number.isNaN(delta) ? null : delta;
}

export function mergeFundRows(
  nested: VersionFund[],
  listed: FundVersion[],
): VersionFundRow[] {
  const byId = new Map(listed.map((fund) => [fund.id, fund]));
  return nested.map((fund) => {
    const extra = byId.get(fund.id);
    if (!extra) {
      return fund;
    }
    return {
      ...fund,
      portfolio_shares: extra.portfolio_shares,
      version_action: extra.version_action,
      modify_shares: extra.modify_shares,
      start_value: extra.start_value ?? fund.start_value,
      end_value: extra.end_value ?? fund.end_value,
      position_value: extra.position_value ?? fund.position_value,
      budget: extra.budget ?? fund.budget,
      budget_delta: extra.budget_delta ?? fund.budget_delta,
      suggested_portfolio_shares:
        extra.suggested_portfolio_shares ?? fund.suggested_portfolio_shares,
      suggested_portfolio_change:
        extra.suggested_portfolio_change ?? fund.suggested_portfolio_change,
      confidence_percentage:
        extra.confidence_percentage ?? fund.confidence_percentage,
      previous_confidence_percentage:
        extra.previous_confidence_percentage ??
        fund.previous_confidence_percentage,
      suggested_portfolio_change_percent:
        extra.suggested_portfolio_change_percent ??
        fund.suggested_portfolio_change_percent,
      suggested_portfolio_change_value:
        extra.suggested_portfolio_change_value ??
        fund.suggested_portfolio_change_value,
      shares: extra.shares ?? fund.shares,
      remaining_shares: extra.remaining_shares ?? fund.remaining_shares,
      allocationActions: extra.allocations,
    };
  });
}

export function pickOpenVersion(
  versions: PortfolioVersion[],
): PortfolioVersion | undefined {
  return versions.find((version) => version.active) ?? versions[0];
}

export function versionDays(
  startedAt: string | null | undefined,
  endedAt: string | null | undefined,
): number | null {
  const start = calendarDay(startedAt);
  const end = calendarDay(endedAt);
  if (!start || !end) {
    return null;
  }
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return null;
  }
  return Math.round((endMs - startMs) / 86_400_000);
}

export function orderedVersions(
  versions: PortfolioVersion[],
): PortfolioVersion[] {
  return [...versions].sort((left, right) => {
    const leftDay = calendarDay(left.started_at) ?? "";
    const rightDay = calendarDay(right.started_at) ?? "";
    if (leftDay !== rightDay) {
      return leftDay.localeCompare(rightDay);
    }
    return left.id.localeCompare(right.id);
  });
}

export function neighborVersions(
  versions: PortfolioVersion[],
  current: PortfolioVersion,
): {
  previous: PortfolioVersion | undefined;
  next: PortfolioVersion | undefined;
} {
  const ordered = orderedVersions(versions);
  const index = ordered.findIndex((version) => version.id === current.id);
  const previous =
    index > 0
      ? ordered[index - 1]
      : versions.find((version) => version.id === current.parent);
  const next =
    index >= 0 && index < ordered.length - 1
      ? ordered[index + 1]
      : versions.find((version) => version.parent === current.id);
  return { previous, next };
}

export function versionLabel(version: PortfolioVersion): string {
  const start = calendarDay(version.started_at) ?? version.id;
  if (version.active) {
    const locked = versionCommitted(version) ? " · Locked" : "";
    return `Active ${start}${locked}`;
  }
  const end = calendarDay(version.ended_at);
  const days = versionDays(version.started_at, version.ended_at);
  const span = days == null ? "" : ` · ${days} ${days === 1 ? "day" : "days"}`;
  if (!end) {
    return `Closed ${start}${span}`;
  }
  return `Closed ${start} – ${end}${span}`;
}

export type SummaryBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "section"; title: string; items: string[] };

const SUMMARY_SECTIONS = [
  "Allocation actions",
  "Generations",
  "Actions",
  "Funds",
] as const;

const SECTION_SPLIT = new RegExp(
  `(?:^|\\s)(${SUMMARY_SECTIONS.join("|")}):\\s+`,
  "g",
);

const DETERMINISTIC_INTRO =
  /^Portfolio version for (.+?)(?: started (\d{4}-\d{2}-\d{2}))?(?: ended (\d{4}-\d{2}-\d{2}))?(?: (start value .+))?$/;

function trimItem(value: string): string {
  return value.trim().replace(/\.$/, "");
}

function introBlocks(intro: string): SummaryBlock[] {
  const match = intro.match(DETERMINISTIC_INTRO);
  if (!match) {
    return intro ? [{ kind: "paragraph", text: intro }] : [];
  }
  const [, name, started, ended, values] = match;
  const blocks: SummaryBlock[] = [
    { kind: "paragraph", text: `Portfolio version for ${name}` },
  ];
  const dates = [
    started ? `started ${started}` : null,
    ended ? `ended ${ended}` : null,
  ].filter((part): part is string => part != null);
  if (dates.length > 0) {
    blocks.push({ kind: "paragraph", text: dates.join(" · ") });
  }
  if (values) {
    blocks.push({ kind: "paragraph", text: values });
  }
  return blocks;
}

function sectionBlocks(text: string): SummaryBlock[] | null {
  const hits = [...text.matchAll(SECTION_SPLIT)];
  if (hits.length === 0) {
    return null;
  }
  const deterministic = text.startsWith("Portfolio version for ");
  if (!deterministic && hits.length < 2) {
    return null;
  }
  const blocks: SummaryBlock[] = [];
  const first = hits[0].index ?? 0;
  blocks.push(...introBlocks(text.slice(0, first).trim()));
  hits.forEach((hit, index) => {
    const title = hit[1];
    const start = (hit.index ?? 0) + hit[0].length;
    const end =
      index + 1 < hits.length
        ? (hits[index + 1].index ?? text.length)
        : text.length;
    const body = trimItem(text.slice(start, end));
    const items = body
      .split(/;\s+/)
      .map(trimItem)
      .filter((item) => item.length > 0);
    if (items.length > 0) {
      blocks.push({ kind: "section", title, items });
    }
  });
  return blocks;
}

export function formatVersionSummary(
  summary: string | null | undefined,
): SummaryBlock[] {
  const text = summary?.trim() ?? "";
  if (!text) {
    return [{ kind: "paragraph", text: "No summary stored for this version." }];
  }
  return text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
    .flatMap((paragraph) => {
      return (
        sectionBlocks(paragraph) ?? [{ kind: "paragraph", text: paragraph }]
      );
    });
}
