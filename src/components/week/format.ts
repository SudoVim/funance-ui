export function money(value: string | number | null | undefined): string {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return String(value);
  }
  return parsed.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

export function percent(value: string | number | null | undefined): string {
  if (value == null || value === "") {
    return "—";
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return String(value);
  }
  return parsed.toLocaleString(undefined, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function activityName(documentPath: string): string {
  const base = documentPath.split("/").pop() || documentPath;
  const prefixed = base.match(/^[0-9a-f]{8}-(.+)$/i);
  return prefixed?.[1] || base;
}

export function pageResults<T>(page: {
  isFilled: boolean;
  success?: boolean;
  data?: { results: T[] };
}): T[] {
  if (!page.isFilled || !page.success || !page.data) {
    return [];
  }
  return page.data.results;
}
