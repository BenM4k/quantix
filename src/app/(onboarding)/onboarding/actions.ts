"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { Err } from "@/lib/server-utils";
import { parseOnboardingInput } from "@/lib/validation/onboarding";
import {
  checkLayeredRateLimit,
  extractClientIp,
} from "@/services/abuse/rate-limiter";
import { requireSession } from "@/services/better-auth/session";
import {
  onboardCompanyService,
  type OnboardingResult,
} from "@/services/onboarding.service";

export async function createCompanyOnboardingAction(
  input: unknown,
): Promise<OnboardingResult> {
  const sessionResult = await requireSession();
  if (!sessionResult.ok) {
    return Err({
      code: "UNAUTHORIZED",
      message: "You must be signed in to create a workspace.",
    });
  }

  const parsed = parseOnboardingInput(input);
  if (!parsed.success) {
    return Err({
      code: "INVALID_INPUT",
      message: parsed.error.issues[0]?.message || "Invalid onboarding input.",
    });
  }

  const requestHeaders = await headers();
  const ip = extractClientIp(requestHeaders);
  const rateLimit = await checkLayeredRateLimit(
    "onboarding_create",
    ip,
    sessionResult.value.user.id,
  );
  if (!rateLimit.allowed) {
    return Err({
      code: "RATE_LIMITED",
      message:
        "Too many workspace creation attempts. Please wait a moment and try again.",
    });
  }

  const res = await onboardCompanyService(parsed.data, {
    userId: sessionResult.value.user.id,
    requestHeaders,
  });

  if (res.ok) {
    const orgId = res.value.organizationId;
    updateTag(CACHE_TAGS.companyProfile(orgId));
    updateTag(CACHE_TAGS.chartOfAccounts(orgId));
    updateTag(CACHE_TAGS.fiscalPeriods(orgId));
    updateTag(CACHE_TAGS.taxRates(orgId));
    updateTag(CACHE_TAGS.warehouse(orgId));
    updateTag(CACHE_TAGS.dashboardKpis(orgId));
    updateTag(CACHE_TAGS.moduleKpis(orgId));
  }

  return res;
}
