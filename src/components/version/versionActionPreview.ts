import { money } from "components/week/format";
import {
  PreviewAllocationBudget,
  PreviewAllocationOverlay,
} from "features/week/previewVersionActions";
import { parseShareInput } from "./FundVersionRow";
import {
  AllocationRowData,
  budgetDeltaSharesText,
  positionActionUsesShares,
} from "./fundVersionView";

export const PREVIEW_DEBOUNCE_MS = 300;

export type AllocationDraftReport = {
  overlay: PreviewAllocationOverlay | null;
  invalid: boolean;
};

export function allocationPreviewOverlay(
  allocation: Pick<
    AllocationRowData,
    "id" | "version_action" | "modify_shares"
  >,
  versionAction: string,
  modifyShares: string,
): AllocationDraftReport {
  const savedAction = allocation.version_action || "HOLD";
  const usesShares = positionActionUsesShares(versionAction);
  if (usesShares && parseShareInput(modifyShares) == null) {
    return { overlay: null, invalid: true };
  }
  const parsedShares = usesShares
    ? parseShareInput(modifyShares)
    : allocation.modify_shares;
  const actionChanged = versionAction !== savedAction;
  const sharesChanged = usesShares && parsedShares !== allocation.modify_shares;
  if (!actionChanged && !sharesChanged) {
    return { overlay: null, invalid: false };
  }
  const overlay: PreviewAllocationOverlay = {
    id: allocation.id,
    version_action: versionAction,
  };
  if (usesShares && parsedShares != null) {
    overlay.modify_shares = parsedShares;
  }
  return { overlay, invalid: false };
}

export function figuresDiffer(
  current: string | number | null | undefined,
  projected: string | number | null | undefined,
): boolean {
  if (projected == null || projected === "") {
    return false;
  }
  if (current == null || current === "") {
    return true;
  }
  const left = Number(current);
  const right = Number(projected);
  if (Number.isNaN(left) || Number.isNaN(right)) {
    return String(current) !== String(projected);
  }
  return left !== right;
}

export function allocationPreviewChanged(
  allocation: Pick<
    AllocationRowData,
    "budget" | "budget_delta" | "budget_delta_shares"
  >,
  preview: PreviewAllocationBudget | null | undefined,
): boolean {
  if (!preview) {
    return false;
  }
  return (
    figuresDiffer(allocation.budget, preview.budget) ||
    figuresDiffer(allocation.budget_delta, preview.budget_delta) ||
    figuresDiffer(allocation.budget_delta_shares, preview.budget_delta_shares)
  );
}

export function previewMoneyDetail(
  currentDetail: string | undefined,
  projected: string | null | undefined,
): string | undefined {
  if (projected == null || projected === "") {
    return currentDetail;
  }
  const preview = `Preview\u00a0${money(projected)}`;
  return currentDetail ? `${currentDetail}\n${preview}` : preview;
}

export function previewGapSharesDetail(
  projected: string | null | undefined,
): string | undefined {
  if (projected == null || projected === "") {
    return undefined;
  }
  return `Preview\u00a0${budgetDeltaSharesText(projected)}`;
}

export function previewByAllocationId(
  allocations: PreviewAllocationBudget[] | undefined,
): Record<string, PreviewAllocationBudget> {
  const byId: Record<string, PreviewAllocationBudget> = {};
  for (const allocation of allocations ?? []) {
    byId[allocation.id] = allocation;
  }
  return byId;
}
