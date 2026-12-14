import type { ErrorEvent, Log } from "@sentry/nextjs";

const SENSITIVE_KEY_PATTERN =
  /^(?:email|e-mail|phone|phonenumber|contactphone|mobile|taxid|taxnumber|tin|password|passwd|secret|token|accesstoken|refreshtoken|idtoken|apikey|authorization|cookie|set-cookie|credential|iban|accountnumber|bankaccount|ip_address|username)$/i;

const EMAIL_VALUE_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const BEARER_VALUE_PATTERN = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;

function normalizeKeyForCheck(key: string): string {
  return key.replace(/[^a-z0-9-]/gi, "").toLowerCase();
}

export function isSensitiveFieldKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (SENSITIVE_KEY_PATTERN.test(lower) || SENSITIVE_KEY_PATTERN.test(normalizeKeyForCheck(key))) {
    return true;
  }
  return (
    lower.includes("password") ||
    lower.includes("secret") ||
    lower.includes("token") ||
    lower.includes("authorization") ||
    lower.includes("cookie") ||
    lower.includes("tax_id") ||
    lower.includes("taxid") ||
    lower.includes("phone") ||
    lower.includes("email")
  );
}

export function scrubText(value: string): string {
  return value
    .replace(EMAIL_VALUE_PATTERN, "[REDACTED_EMAIL]")
    .replace(BEARER_VALUE_PATTERN, "Bearer [REDACTED]");
}

export function scrubValue(
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>(),
): unknown {
  if (typeof value === "string") {
    return scrubText(value);
  }

  if (value === null || typeof value !== "object") {
    return value;
  }

  if (depth >= 8) {
    return "[Truncated]";
  }

  if (seen.has(value)) {
    return "[Circular]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, depth + 1, seen));
  }

  if (value instanceof Date || value instanceof RegExp) {
    return value;
  }

  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveFieldKey(k)) {
      sanitized[k] = "[REDACTED]";
    } else {
      sanitized[k] = scrubValue(v, depth + 1, seen);
    }
  }
  return sanitized;
}

function scrubRecord(
  record: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!record) return undefined;
  return scrubValue(record) as Record<string, unknown>;
}

function scrubUrlQuery(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return rawUrl;
  const cleaned = scrubText(rawUrl);
  const queryIndex = cleaned.indexOf("?");
  if (queryIndex === -1) return cleaned;

  const base = cleaned.slice(0, queryIndex);
  const query = cleaned.slice(queryIndex + 1);
  try {
    const params = new URLSearchParams(query);
    for (const key of Array.from(params.keys())) {
      if (isSensitiveFieldKey(key)) {
        params.set(key, "[REDACTED]");
      } else {
        const val = params.get(key);
        if (val !== null) {
          params.set(key, scrubText(val));
        }
      }
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  } catch {
    return `${base}?[REDACTED]`;
  }
}

/**
 * Strips PII (emails, phones, tax IDs, tokens, cookies, passwords) from Sentry
 * ErrorEvents before transmission. Preserves only `user.id` on `event.user`.
 */
export function sanitizeSentryEvent<T extends ErrorEvent>(event: T): T {
  const next = { ...event };

  if (next.user) {
    next.user = next.user.id !== undefined ? { id: next.user.id } : {};
  }

  if (next.message) {
    next.message = scrubText(next.message);
  }

  if (next.tags) {
    next.tags = scrubRecord(next.tags as Record<string, unknown>) as T["tags"];
  }

  if (next.extra) {
    next.extra = scrubRecord(next.extra);
  }

  if (next.contexts) {
    next.contexts = scrubRecord(
      next.contexts as Record<string, unknown>,
    ) as T["contexts"];
  }

  if (next.breadcrumbs) {
    next.breadcrumbs = next.breadcrumbs.map((crumb) => ({
      ...crumb,
      ...(crumb.message ? { message: scrubText(crumb.message) } : {}),
      ...(crumb.data ? { data: scrubRecord(crumb.data) } : {}),
    }));
  }

  if (next.request) {
    next.request = {
      ...next.request,
      ...(next.request.url ? { url: scrubUrlQuery(next.request.url) } : {}),
      ...(next.request.query_string
        ? {
            query_string:
              typeof next.request.query_string === "string"
                ? scrubText(next.request.query_string)
                : (scrubValue(next.request.query_string) as typeof next.request.query_string),
          }
        : {}),
      ...(next.request.headers
        ? { headers: scrubRecord(next.request.headers) as Record<string, string> }
        : {}),
      ...(next.request.cookies ? { cookies: { redacted: "[REDACTED]" } } : {}),
      ...(next.request.data !== undefined
        ? { data: scrubValue(next.request.data) }
        : {}),
    };
  }

  if (next.exception?.values) {
    next.exception = {
      ...next.exception,
      values: next.exception.values.map((ex) => ({
        ...ex,
        ...(ex.value ? { value: scrubText(ex.value) } : {}),
      })),
    };
  }

  return next;
}

export interface ScrubbableSpan {
  name?: string;
  description?: string;
  data?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
}

/**
 * Strips PII from Sentry tracing spans (`StreamedSpanJSON` or static `SpanJSON`)
 * before transmission.
 */
export function sanitizeSentrySpan<T extends ScrubbableSpan>(span: T): T {
  const next = { ...span } as T & ScrubbableSpan;

  if (typeof next.name === "string") {
    next.name = scrubText(next.name);
  }

  if (typeof next.description === "string") {
    next.description = scrubText(next.description);
  }

  if (next.data) {
    next.data = scrubRecord(next.data);
  }

  if (next.attributes) {
    next.attributes = scrubRecord(next.attributes);
  }

  return next;
}

/**
 * Strips PII (emails, phones, tax IDs, tokens, passwords) from Sentry structured logs
 * before transmission.
 */
export function sanitizeSentryLog<T extends Log>(log: T): T {
  const next = { ...log };

  if (typeof next.message === "string") {
    next.message = scrubText(next.message) as T["message"];
  }

  if (next.attributes) {
    next.attributes = scrubRecord(next.attributes);
  }

  return next;
}
