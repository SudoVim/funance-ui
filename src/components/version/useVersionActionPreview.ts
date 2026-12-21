import { useEffect, useRef, useState } from "react";
import {
  PreviewAllocationOverlay,
  VersionActionsPreview,
  previewVersionActions,
} from "features/week/previewVersionActions";
import { PREVIEW_DEBOUNCE_MS } from "./versionActionPreview";

export type VersionActionPreviewState = {
  preview: VersionActionsPreview | null;
  error: string | null;
  pending: boolean;
};

export function useVersionActionPreview({
  fundVersionId,
  active,
  overlays,
  paused = false,
}: {
  fundVersionId: string;
  active: boolean;
  overlays: PreviewAllocationOverlay[];
  paused?: boolean;
}): VersionActionPreviewState {
  const [preview, setPreview] = useState<VersionActionsPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const requestId = useRef(0);
  const overlayKey = JSON.stringify(overlays);

  useEffect(() => {
    const nextOverlays = JSON.parse(overlayKey) as PreviewAllocationOverlay[];
    if (!active || nextOverlays.length === 0) {
      requestId.current += 1;
      setPreview(null);
      setError(null);
      setPending(false);
      return;
    }
    if (paused) {
      requestId.current += 1;
      setPending(false);
      return;
    }

    const currentRequest = ++requestId.current;
    const controller = new AbortController();
    setPending(true);
    const timer = window.setTimeout(() => {
      previewVersionActions(
        fundVersionId,
        nextOverlays,
        controller.signal,
      ).then((result) => {
        if (currentRequest !== requestId.current) {
          return;
        }
        if (!result.success && result.aborted) {
          return;
        }
        if (result.success) {
          setPreview(result.data);
          setError(null);
        } else {
          setError(result.error);
        }
        setPending(false);
      });
    }, PREVIEW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, fundVersionId, overlayKey, paused]);

  return { preview, error, pending };
}
