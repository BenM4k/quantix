const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

function sanitizeCsvCell(raw: string | number | boolean | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "number" || typeof raw === "boolean") {
    return String(raw);
  }

  let str = String(raw);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>,
): string {
  const lines = [
    headers.map((h) => sanitizeCsvCell(h)).join(","),
    ...rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(",")),
  ];
  return lines.join("\r\n");
}
