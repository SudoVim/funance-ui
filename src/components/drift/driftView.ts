import { DriftBasis, DriftTickerRow } from "features/week/types";
import { percent } from "components/week/format";

export const DEFAULT_DRIFT_BASIS: DriftBasis = "holdings_vs_planning";

export const DRIFT_BASIS_OPTIONS: Array<{ value: DriftBasis; label: string }> =
  [
    {
      value: "holdings_vs_planning",
      label: "Holdings vs planning",
    },
    {
      value: "planning_vs_template",
      label: "Planning vs template",
    },
    {
      value: "holdings_vs_template",
      label: "Holdings vs template",
    },
  ];

export function signedPercent(value: string | null | undefined): string {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return String(value);
  }
  const formatted = parsed.toLocaleString(undefined, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (parsed > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

export function deltaFieldForBasis(
  basis: DriftBasis,
): keyof Pick<
  DriftTickerRow,
  "holdings_vs_planning" | "planning_vs_template" | "holdings_vs_template"
> {
  if (basis === "planning_vs_template") {
    return "planning_vs_template";
  }
  if (basis === "holdings_vs_template") {
    return "holdings_vs_template";
  }
  return "holdings_vs_planning";
}

export function breachFieldForBasis(
  basis: DriftBasis,
): keyof Pick<
  DriftTickerRow,
  | "holdings_vs_planning_breach"
  | "planning_vs_template_breach"
  | "holdings_vs_template_breach"
> {
  if (basis === "planning_vs_template") {
    return "planning_vs_template_breach";
  }
  if (basis === "holdings_vs_template") {
    return "holdings_vs_template_breach";
  }
  return "holdings_vs_planning_breach";
}

export function sortDriftRows(
  rows: DriftTickerRow[],
  basis: DriftBasis,
): DriftTickerRow[] {
  const field = deltaFieldForBasis(basis);
  return [...rows].sort((left, right) => {
    const leftDelta = left[field];
    const rightDelta = right[field];
    const leftMag =
      leftDelta == null || leftDelta === "" ? 0 : Math.abs(Number(leftDelta));
    const rightMag =
      rightDelta == null || rightDelta === ""
        ? 0
        : Math.abs(Number(rightDelta));
    if (rightMag !== leftMag) {
      return rightMag - leftMag;
    }
    return left.ticker.localeCompare(right.ticker);
  });
}

export function hasNullTemplate(rows: DriftTickerRow[]): boolean {
  return rows.some((row) => row.template_weight == null);
}

export function parseDriftBand(raw: string): {
  valid: string | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { valid: "", error: null };
  }
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed) || parsed < 0) {
    return {
      valid: null,
      error: "Enter a non-negative percent.",
    };
  }
  return { valid: trimmed, error: null };
}

/** API echoes band as a weight string; display as percent points for humans. */
export function bandDisplay(echoedBand: string | null): string | null {
  if (echoedBand == null || echoedBand === "") {
    return null;
  }
  return percent(echoedBand);
}
