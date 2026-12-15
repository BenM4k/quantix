import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import * as Sentry from "@sentry/nextjs";
import { logger } from "@/lib/logger";

export type RateLimitPolicy =
  | "auth_sign_in"
  | "auth_sign_up"
  | "auth_password_reset"
  | "auth_passkey"
  | "report_export"
  | "storage_upload"
  | "onboarding_create";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
  degraded?: boolean;
}

interface PolicyConfig {
  limit: number;
  windowSeconds: number;
  identifierLimit?: number;
  failMode: "open" | "closed";
}

const POLICY_CONFIGS: Record<RateLimitPolicy, PolicyConfig> = {
  auth_sign_in: {
    limit: 20,
    windowSeconds: 60,
    identifierLimit: 8,
    failMode: "closed",
  },
  auth_sign_up: {
    limit: 10,
    windowSeconds: 600,
    identifierLimit: 4,
    failMode: "closed",
  },
  auth_password_reset: {
    limit: 10,
    windowSeconds: 600,
    identifierLimit: 3,
    failMode: "closed",
  },
  auth_passkey: {
    limit: 30,
    windowSeconds: 60,
    failMode: "closed",
  },
  report_export: {
    limit: 30,
    windowSeconds: 60,
    failMode: "open",
  },
  storage_upload: {
    limit: 40,
    windowSeconds: 60,
    failMode: "open",
  },
  onboarding_create: {
    limit: 10,
    windowSeconds: 600,
    identifierLimit: 5,
    failMode: "open",
  },
};

const inMemoryHits = new Map<string, number[]>();
const ratelimiterCache = new Map<string, Ratelimit>();
let redisClient: Redis | null = null;
let warnedMissingRedisInDev = false;

export function clearRateLimitStore(): void {
  inMemoryHits.clear();
}

export function extractClientIp(headerStore: Pick<Headers, "get">): string {
  const cfIp = headerStore.get("cf-connecting-ip");
  if (cfIp && cfIp.trim()) {
    return cfIp.trim().slice(0, 64);
  }

  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first.slice(0, 64);
    }
  }

  const realIp = headerStore.get("x-real-ip");
  if (realIp && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }

  return "127.0.0.1";
}

function runInMemorySlidingWindow(
  bucketKey: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;

  const existing = inMemoryHits.get(bucketKey) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    const resetAt = oldest + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    inMemoryHits.set(bucketKey, active);
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  active.push(now);
  inMemoryHits.set(bucketKey, active);
  const oldest = active[0] ?? now;
  const resetAt = oldest + windowMs;

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - active.length),
    resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
  };
}

function getUpstashRatelimiter(
  policy: RateLimitPolicy,
  limit: number,
  windowSeconds: number,
): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis({ url, token });
  }

  const cacheKey = `${policy}:${limit}:${windowSeconds}`;
  const cached = ratelimiterCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const limiter = new Ratelimit({
    redis: redisClient,
    limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    prefix: `quantix:rl:${policy}`,
  });
  ratelimiterCache.set(cacheKey, limiter);
  return limiter;
}

function handleRateLimiterUnavailable(
  policy: RateLimitPolicy,
  config: PolicyConfig,
  limit: number,
  reason: unknown,
): RateLimitResult {
  logger.error("Distributed rate limiter unavailable", {
    policy,
    failMode: config.failMode,
    reason,
  });

  try {
    Sentry.captureException(
      reason instanceof Error
        ? reason
        : new Error(`Rate limiter unavailable for policy: ${policy}`),
      {
        tags: { policy, fail_mode: config.failMode },
      },
    );
  } catch {
    // Never fail request handling if Sentry is uninitialized
  }

  const now = Date.now();
  const resetAt = now + config.windowSeconds * 1000;

  if (config.failMode === "closed") {
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds: config.windowSeconds,
      degraded: true,
    };
  }

  return {
    allowed: true,
    limit,
    remaining: limit,
    resetAt,
    retryAfterSeconds: 0,
    degraded: true,
  };
}

async function evaluateBucket(
  policy: RateLimitPolicy,
  bucketSuffix: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const config = POLICY_CONFIGS[policy];
  const nodeEnv = process.env.NODE_ENV;

  if (nodeEnv === "test") {
    return runInMemorySlidingWindow(`${policy}:${bucketSuffix}`, limit, windowSeconds);
  }

  const limiter = getUpstashRatelimiter(policy, limit, windowSeconds);
  if (!limiter) {
    if (nodeEnv !== "production") {
      if (!warnedMissingRedisInDev) {
        warnedMissingRedisInDev = true;
        logger.warn(
          "UPSTASH_REDIS_REST_URL/TOKEN not set; using in-memory rate limit fallback in non-production",
        );
      }
      return runInMemorySlidingWindow(`${policy}:${bucketSuffix}`, limit, windowSeconds);
    }

    return handleRateLimiterUnavailable(
      policy,
      config,
      limit,
      new Error("Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN in production"),
    );
  }

  try {
    const res = await limiter.limit(bucketSuffix);
    const now = Date.now();
    return {
      allowed: res.success,
      limit: res.limit,
      remaining: res.remaining,
      resetAt: res.reset,
      retryAfterSeconds: Math.max(1, Math.ceil((res.reset - now) / 1000)),
    };
  } catch (cause) {
    return handleRateLimiterUnavailable(policy, config, limit, cause);
  }
}

export async function checkRateLimit(
  policy: RateLimitPolicy,
  key: string,
): Promise<RateLimitResult> {
  const config = POLICY_CONFIGS[policy];
  return evaluateBucket(policy, key, config.limit, config.windowSeconds);
}

export async function checkLayeredRateLimit(
  policy: RateLimitPolicy,
  ip: string,
  identifier?: string | null,
): Promise<RateLimitResult> {
  const config = POLICY_CONFIGS[policy];
  const ipResult = await evaluateBucket(
    policy,
    `ip:${ip}`,
    config.limit,
    config.windowSeconds,
  );
  if (!ipResult.allowed) {
    return ipResult;
  }

  const normalizedId = identifier?.trim().toLowerCase();
  if (normalizedId && config.identifierLimit) {
    return evaluateBucket(
      policy,
      `id:${ip}:${normalizedId}`,
      config.identifierLimit,
      config.windowSeconds,
    );
  }

  return ipResult;
}
