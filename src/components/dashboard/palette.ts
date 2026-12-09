export const FUND_COLORS = [
  "#1d4ed8",
  "#d42769",
  "#b45309",
  "#0f766e",
  "#7c3aed",
  "#0369a1",
];
export const CASH_COLOR = "#64748b";
export const OTHER_COLOR = "#94a3b8";

export function layerColor(id: string, index: number) {
  if (id === "cash") {
    return CASH_COLOR;
  }
  if (id === "other") {
    return OTHER_COLOR;
  }
  return FUND_COLORS[index % FUND_COLORS.length];
}
