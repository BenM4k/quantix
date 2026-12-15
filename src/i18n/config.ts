export const LOCALES = ["en", "fr"] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "en";
export const LOCALE_COOKIE_NAME = "QUANTIX_LOCALE";

export const WORKSPACE_INTL_NAMESPACES = [
  "workspace",
  "reports",
  "accounting",
  "settings",
] as const;

export const ONBOARDING_INTL_NAMESPACES = ["onboarding"] as const;

export const SCOPED_INTL_NAMESPACES = [
  ...WORKSPACE_INTL_NAMESPACES,
  ...ONBOARDING_INTL_NAMESPACES,
] as const;

export function isValidLocale(
  value: string | null | undefined,
): value is AppLocale {
  return value === "en" || value === "fr";
}

export function resolveLocaleFromAcceptLanguage(
  acceptLanguageHeader: string | null,
): AppLocale {
  if (!acceptLanguageHeader) {
    return DEFAULT_LOCALE;
  }

  const weighted = acceptLanguageHeader
    .split(",")
    .map((entry) => {
      const [rawTag, ...params] = entry.trim().split(";");
      const tag = rawTag?.toLowerCase().trim() ?? "";
      let q = 1;
      for (const param of params) {
        const [k, v] = param.trim().split("=");
        if (k === "q" && v) {
          const parsed = Number.parseFloat(v);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag, q };
    })
    .filter((item) => item.tag.length > 0 && item.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of weighted) {
    const base = tag.split("-")[0];
    if (isValidLocale(base)) {
      return base;
    }
  }

  return DEFAULT_LOCALE;
}

export function omitNamespaces<T extends Record<string, unknown>>(
  messages: T,
  namespacesToOmit: readonly string[],
): Record<string, unknown> {
  const omitSet = new Set(namespacesToOmit);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(messages)) {
    if (!omitSet.has(key)) {
      result[key] = value;
    }
  }
  return result;
}

export function pickNamespaces<T extends Record<string, unknown>>(
  messages: T,
  namespacesToPick: readonly string[],
): Record<string, unknown> {
  const pickSet = new Set(namespacesToPick);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(messages)) {
    if (pickSet.has(key)) {
      result[key] = value;
    }
  }
  return result;
}
