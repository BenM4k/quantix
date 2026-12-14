export function normalizeSafeCallback(
  raw: string | null | undefined,
): string | null;
export function normalizeSafeCallback(
  raw: string | null | undefined,
  fallback: string,
): string;
export function normalizeSafeCallback(
  raw: string | null | undefined,
  fallback?: string,
): string | null {
  if (!raw) {
    return fallback ?? null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return fallback ?? null;
  }

  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/\\")
  ) {
    return trimmed;
  }

  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(trimmed, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return `${parsed.pathname}${parsed.search}`;
      }
    } catch {
      // Ignore malformed URLs and fall back
    }
  }

  return fallback ?? null;
}

export function getSafeCallbackUrl(fallback: string): string {
  if (typeof window === "undefined") {
    return fallback;
  }
  const raw = new URLSearchParams(window.location.search).get("callback");
  return normalizeSafeCallback(raw, fallback);
}

export function appendCallbackParam(
  path: string,
  callback: string | null | undefined,
): string {
  const safeCallback = normalizeSafeCallback(callback);
  if (!safeCallback) {
    return path;
  }
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}callback=${encodeURIComponent(safeCallback)}`;
}
