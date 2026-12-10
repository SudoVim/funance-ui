import { useLocation, useSearchParams } from "react-router";
import { withRange } from "./paths";
import { VALUE_RANGES, ValueRange } from "./valueHistory";

export function parseRange(value: string | null): ValueRange {
  if (value != null && (VALUE_RANGES as readonly string[]).includes(value)) {
    return value as ValueRange;
  }
  return "1y";
}

export function useHoldingRange() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const range = parseRange(params.get("range"));
  return {
    range,
    rangeHref: (next: ValueRange) => withRange(pathname, next),
  };
}
