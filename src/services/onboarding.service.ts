import "server-only";

import { auth } from "@/services/better-auth/auth";
import { withTenantTransaction } from "@/lib/tenant-context";
import {
  getDefaultOrganizationIdForUser,
  organizationSlugExists,
  setSessionActiveOrganization,
} from "@/dal/auth/queries";
import {
  createCompanyProfile,
  createTaxRate,
} from "@/dal/company-profile/mutations";
import {
  seedDefaultBankAccount,
  seedDefaultChartOfAccounts,
} from "@/dal/ledger-account/mutations";
import { upsertWarehouse } from "@/dal/warehouse/queries";
import { createFiscalYearWithPeriods } from "@/dal/fiscal-period/mutations";
import { insertAuditLog } from "@/dal/audit/mutations";
import { buildFiscalYearSchedule } from "@/lib/accounting/fiscal-schedule";
import { slugifyCompanyName, type OnboardingInput } from "@/lib/validation/onboarding";
import { Err, Ok, tryCatch, type Result } from "@/lib/server-utils";
import { logger } from "@/lib/logger";

export type OnboardingResult = Result<
  { success: boolean; organizationId: string },
  { code: string; message: string }
>;

export type OnboardingGateDecision =
  | { action: "redirect_dashboard" }
  | { action: "render_form"; isAdditionalCompany: boolean };

export async function resolveOnboardingGateService(
  session: {
    id: string;
    userId: string;
    activeOrganizationId?: string | null;
  },
  isNewRequested: boolean,
): Promise<OnboardingGateDecision> {
  const existingOrgId =
    session.activeOrganizationId ??
    (await getDefaultOrganizationIdForUser(session.userId));

  if (existingOrgId && !isNewRequested) {
    if (!session.activeOrganizationId) {
      await setSessionActiveOrganization(session.id, existingOrgId);
    }
    return { action: "redirect_dashboard" };
  }

  return {
    action: "render_form",
    isAdditionalCompany: Boolean(existingOrgId) && isNewRequested,
  };
}

async function resolveUniqueOrganizationSlug(
  preferredSlugOrName: string,
): Promise<string> {
  const baseSlug = slugifyCompanyName(preferredSlugOrName);
  const exists = await organizationSlugExists(baseSlug);

  if (!exists) {
    return baseSlug;
  }

  return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
}

function isOrganizationLimitError(cause: unknown): boolean {
  if (!cause || typeof cause !== "object") return false;
  const err = cause as { code?: unknown; message?: unknown };
  const code = typeof err.code === "string" ? err.code : "";
  const message = typeof err.message === "string" ? err.message : "";
  return (
    /ORGANIZATION_LIMIT|TOO_MANY_ORGANIZATIONS/i.test(code) ||
    /maximum.*organization|organization.*limit/i.test(message)
  );
}

export async function onboardCompanyService(
  input: OnboardingInput,
  context: { userId: string; requestHeaders: Headers },
): Promise<OnboardingResult> {
  const slugResult = await tryCatch(
    () => resolveUniqueOrganizationSlug(input.companySlug || input.companyName),
    (cause) => {
      logger.error("Failed to resolve unique organization slug", {
        userId: context.userId,
        cause,
      });
      return {
        code: "ONBOARDING_ERROR",
        message: "Unable to complete workspace setup. Please try again.",
      };
    },
  );
  if (!slugResult.ok) return slugResult;

  const slug = slugResult.value;

  const orgResult = await tryCatch(
    () =>
      auth.api.createOrganization({
        body: {
          name: input.companyName,
          slug,
        },
        headers: context.requestHeaders,
      }),
    (cause) => {
      if (isOrganizationLimitError(cause)) {
        return {
          code: "ORGANIZATION_LIMIT_REACHED",
          message:
            "You have reached the maximum number of organizations for your account.",
        };
      }
      logger.error("Failed to create organization during onboarding", {
        userId: context.userId,
        cause,
      });
      return {
        code: "CREATE_ORGANIZATION_FAILED",
        message: "Unable to create organization. Please try again.",
      };
    },
  );
  if (!orgResult.ok) return orgResult;

  const org = orgResult.value;
  if (!org) {
    return Err({
      code: "CREATE_ORGANIZATION_FAILED",
      message: "Unable to create organization. Please try again.",
    });
  }

  const provisionResult = await tryCatch(
    async () => {
      await auth.api.setActiveOrganization({
        body: { organizationId: org.id },
        headers: context.requestHeaders,
      });

      return withTenantTransaction(org.id, async (tx): Promise<OnboardingResult> => {
        const profile = await createCompanyProfile(tx, {
          organizationId: org.id,
          companyType: input.companyType,
          baseCurrency: input.baseCurrency,
          dateFormat: input.dateFormat,
          fiscalYearStartMonth: input.fiscalYearStartMonth,
          fiscalYearStartDay: input.fiscalYearStartDay,
        });

        if (!profile) {
          return Err({
            code: "ONBOARDING_ERROR",
            message: "Unable to complete workspace setup. Please try again.",
          });
        }

        await seedDefaultChartOfAccounts(tx, org.id);
        await seedDefaultBankAccount(
          tx,
          org.id,
          input.bankAccountName || "Primary Cash / Bank",
        );
        await upsertWarehouse(tx, org.id, {
          name: input.warehouseName || "Main Warehouse",
          address: input.warehouseAddress || null,
        });

        const currentYear = new Date().getUTCFullYear();
        const schedule = buildFiscalYearSchedule(
          currentYear,
          input.fiscalYearStartMonth,
          input.fiscalYearStartDay,
        );

        const fiscalYear = await createFiscalYearWithPeriods(tx, {
          organizationId: org.id,
          ...schedule,
        });

        if (!fiscalYear) {
          return Err({
            code: "ONBOARDING_ERROR",
            message: "Unable to complete workspace setup. Please try again.",
          });
        }

        const taxName = input.defaultTaxName.trim();
        const taxRateRaw = input.defaultTaxRatePercent.trim();
        if (taxName && taxRateRaw) {
          await createTaxRate(tx, {
            organizationId: org.id,
            name: taxName,
            ratePercent: Number(taxRateRaw).toFixed(4),
            isDefault: true,
            active: true,
          });
        }

        await insertAuditLog(tx, {
          organizationId: org.id,
          userId: context.userId,
          entityType: "company_profile",
          entityId: org.id,
          action: "create",
          after: {
            companyName: input.companyName,
            slug,
            companyType: input.companyType,
            baseCurrency: input.baseCurrency,
            dateFormat: input.dateFormat,
            fiscalYearStartMonth: input.fiscalYearStartMonth,
            fiscalYearStartDay: input.fiscalYearStartDay,
            warehouseName: input.warehouseName,
            bankAccountName: input.bankAccountName,
            defaultTaxName: taxName || null,
          },
        });

        return Ok({ success: true, organizationId: org.id });
      });
    },
    (cause) => {
      logger.error("Failed to provision tenant workspace during onboarding", {
        userId: context.userId,
        organizationId: org.id,
        cause,
      });
      return {
        code: "ONBOARDING_ERROR",
        message: "Unable to complete workspace setup. Please try again.",
      };
    },
  );

  if (!provisionResult.ok || !provisionResult.value.ok) {
    try {
      await auth.api.deleteOrganization({
        body: { organizationId: org.id },
        headers: context.requestHeaders,
      });
    } catch (cleanupCause) {
      logger.error("Failed to clean up orphaned organization after onboarding failure", {
        userId: context.userId,
        organizationId: org.id,
        cause: cleanupCause,
      });
    }

    return provisionResult.ok ? provisionResult.value : provisionResult;
  }

  return provisionResult.value;
}
