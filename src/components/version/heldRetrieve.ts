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

type PageLike<T> = {
  isFilled: boolean;
  success?: boolean;
  data?: { results: T[] };
};

export function useHeldPage<T>(page: PageLike<T>, key: string): PageLike<T> {
  const live = page.isFilled && page.success && page.data ? page : null;
  const [held, setHeld] = useState<{ key: string; page: PageLike<T> } | null>(
    live ? { key, page: live } : null,
  );
  if (live && (held?.page !== live || held.key !== key)) {
    setHeld({ key, page: live });
  }
  if (live) {
    return live;
  }
  if (held && held.key === key) {
    return held.page;
  }
  return page;
}
