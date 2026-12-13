import { type NextRequest, NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/services/better-auth/auth";
import {
  checkLayeredRateLimit,
  extractClientIp,
  type RateLimitPolicy,
} from "@/services/abuse/rate-limiter";

const baseHandlers = toNextJsHandler(auth);

export const GET = baseHandlers.GET;

function resolveAuthPostPolicy(pathname: string): {
  policy: RateLimitPolicy;
  usesEmailIdentifier: boolean;
} | null {
  if (pathname.includes("/passkey")) {
    return { policy: "auth_passkey", usesEmailIdentifier: false };
  }
  if (pathname.includes("/sign-up")) {
    return { policy: "auth_sign_up", usesEmailIdentifier: true };
  }
  if (pathname.includes("/sign-in")) {
    return { policy: "auth_sign_in", usesEmailIdentifier: true };
  }
  if (
    pathname.includes("/request-password-reset") ||
    pathname.includes("/forget-password")
  ) {
    return { policy: "auth_password_reset", usesEmailIdentifier: true };
  }
  return null;
}

async function extractEmailIdentifier(req: NextRequest): Promise<string | undefined> {
  try {
    const body = (await req.clone().json()) as { email?: unknown };
    return typeof body?.email === "string" ? body.email : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(req: NextRequest): Promise<Response> {
  const matched = resolveAuthPostPolicy(req.nextUrl.pathname);

  if (matched) {
    const ip = extractClientIp(req.headers);
    const identifier = matched.usesEmailIdentifier
      ? await extractEmailIdentifier(req)
      : undefined;

    const rateLimit = await checkLayeredRateLimit(matched.policy, ip, identifier);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          message: "Too many requests. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfterSeconds),
          },
        },
      );
    }
  }

  return baseHandlers.POST(req);
}
