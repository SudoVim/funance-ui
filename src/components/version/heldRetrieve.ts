import { useState } from "react";

type RetrieveLike<T> = {
  isFilled: boolean;
  success?: boolean;
  data?: T;
};

export function useHeldRetrieve<T extends { id: string }>(
  endpoint: RetrieveLike<T>,
  id: string,
): T | null {
  const live =
    endpoint.isFilled && endpoint.success && endpoint.data
      ? endpoint.data
      : null;
  const [held, setHeld] = useState<T | null>(live);
  if (live && held !== live) {
    setHeld(live);
  }
  return live ?? (held && held.id === id ? held : null);
}
