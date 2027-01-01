export type SnapshotHoldingWrite = {
  symbol: string;
  weight: string;
};

export type ParseHoldingsResult =
  { ok: true; holdings: SnapshotHoldingWrite[] } | { ok: false; error: string };

/**
 * Parse pasted JSON for snapshot create. Accepts a holdings array or
 * `{ holdings: [...] }` with string or numeric weights.
 */
export function parseHoldingsJson(text: string): ParseHoldingsResult {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste JSON holdings or choose a CSV file." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "Holdings JSON is not valid." };
  }
  let rows: unknown[];
  if (Array.isArray(parsed)) {
    rows = parsed;
  } else if (
    parsed !== null &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { holdings?: unknown }).holdings)
  ) {
    rows = (parsed as { holdings: unknown[] }).holdings;
  } else {
    return {
      ok: false,
      error: "Use a JSON array or an object with a holdings array.",
    };
  }
  const holdings: SnapshotHoldingWrite[] = [];
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (row === null || typeof row !== "object") {
      return { ok: false, error: `Row ${index + 1} is not an object.` };
    }
    const symbol = (row as { symbol?: unknown }).symbol;
    const weight = (row as { weight?: unknown }).weight;
    if (typeof symbol !== "string" || !symbol.trim()) {
      return { ok: false, error: `Row ${index + 1} needs a symbol string.` };
    }
    if (
      weight === undefined ||
      weight === null ||
      (typeof weight !== "string" && typeof weight !== "number")
    ) {
      return { ok: false, error: `Row ${index + 1} needs a weight.` };
    }
    holdings.push({
      symbol: symbol.trim(),
      weight: String(weight),
    });
  }
  if (holdings.length === 0) {
    return { ok: false, error: "Add at least one holding." };
  }
  return { ok: true, holdings };
}
