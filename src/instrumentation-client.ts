import * as Sentry from "@sentry/nextjs";
import { sanitizeSentryEvent, sanitizeSentrySpan } from "@/lib/sentry-privacy";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  beforeSend: (event) => sanitizeSentryEvent(event),
  beforeSendSpan: (span) => sanitizeSentrySpan(span),
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
