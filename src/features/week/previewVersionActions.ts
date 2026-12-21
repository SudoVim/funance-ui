import { API_URL, DefaultError, apiAuth, getError } from "features/api/request";

export type PreviewAllocationOverlay = {
  id: string;
  version_action?: string;
  modify_shares?: number;
};

export type PreviewAllocationBudget = {
  id: string;
  ticker: string;
  budget: string;
  budget_delta: string;
  budget_delta_shares: string;
};

export type VersionActionsPreview = {
  id: string;
  budget: string;
  budget_delta: string;
  allocations: PreviewAllocationBudget[];
};

export type PreviewVersionActionsResult =
  | { success: true; data: VersionActionsPreview }
  | { success: false; error: string; aborted?: boolean };

function previewPath(id: string): string {
  return `${API_URL}fund_versions/${encodeURIComponent(id)}/preview_version_actions/`;
}

export async function previewVersionActions(
  id: string,
  allocations: PreviewAllocationOverlay[],
  signal?: AbortSignal,
): Promise<PreviewVersionActionsResult> {
  try {
    const response = await fetch(previewPath(id), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Token ${apiAuth.token}`,
      },
      body: JSON.stringify(allocations.length === 0 ? {} : { allocations }),
      signal,
    });
    const data = (await response.json()) as
      VersionActionsPreview | DefaultError;
    if (response.status >= 200 && response.status < 300) {
      return { success: true, data: data as VersionActionsPreview };
    }
    return {
      success: false,
      error:
        getError(data as DefaultError) ?? "Could not preview the new budget.",
    };
  } catch (error) {
    if (
      signal?.aborted ||
      (error instanceof DOMException && error.name === "AbortError")
    ) {
      return {
        success: false,
        error: "Preview cancelled.",
        aborted: true,
      };
    }
    return {
      success: false,
      error: "Could not preview the new budget.",
    };
  }
}
