import "server-only";
import * as Sentry from "@sentry/nextjs";

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|apikey|api_key|accesskey|access_key/i;

function redactValue(value: unknown, seen = new WeakSet<object>()): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value !== "object") return value;

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
    };
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (seen.has(value)) {
    return "[Circular]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redactValue(v, seen);
    }
  }
  return out;
}

export function formatLogEntry(
  level: "info" | "warn" | "error" | "audit",
  message: string,
  meta?: Record<string, unknown>,
): string {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta ? (redactValue(meta) as Record<string, unknown>) : {}),
  };
  return JSON.stringify(payload);
}

function emitSentryLog(
  level: "info" | "warn" | "error",
  message: string,
  meta?: Record<string, unknown>,
): void {
  if (!Sentry.isEnabled()) return;
  const attrs = meta ? (redactValue(meta) as Record<string, unknown>) : undefined;
  Sentry.logger[level](message, attrs);
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    console.info(formatLogEntry("info", message, meta));
    emitSentryLog("info", message, meta);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(formatLogEntry("warn", message, meta));
    emitSentryLog("warn", message, meta);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    console.error(formatLogEntry("error", message, meta));
    emitSentryLog("error", message, meta);
  },
  audit(message: string, meta?: Record<string, unknown>): void {
    console.info(formatLogEntry("audit", message, meta));
    emitSentryLog("info", message, { ...(meta ?? {}), audit: true });
  },
};
