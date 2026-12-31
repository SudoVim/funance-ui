import { actions } from "features";
import { Dispatch, UnknownAction } from "redux";

export type ConfidenceSaveParsed = {
  weekly: number | null;
  monthly: number | null;
  quarterly: number | null;
};

export function dispatchConfidenceSave(
  dispatch: Dispatch<UnknownAction>,
  options: {
    planningEditable: boolean;
    allocationId: string;
    parsed: ConfidenceSaveParsed;
    onWillDispatch?: () => void;
  },
): void {
  if (!options.planningEditable) {
    return;
  }
  const { weekly, monthly, quarterly } = options.parsed;
  if (weekly == null || monthly == null || quarterly == null) {
    return;
  }
  options.onWillDispatch?.();
  dispatch(
    actions.week.updateAllocation.request({
      id: options.allocationId,
      weekly_confidence: weekly,
      monthly_confidence: monthly,
      quarterly_confidence: quarterly,
    }),
  );
}
