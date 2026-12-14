import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization, admin } from "better-auth/plugins";
import { passkey, getAuthenticatorName } from "@better-auth/passkey";
import { db } from "../drizzle";
import { Resend } from "resend";
import {
  accountant,
  owner,
  staff,
  ac,
  admin as adminRole,
  platformAdmin,
} from "./permissions";
import { resolveAuthOrigins } from "./auth-origins";
import * as schema from "@/services/drizzle/schemas";
import { nextCookies } from "better-auth/next-js";
import { inngest } from "@/lib/inngest";
import { logger } from "@/lib/logger";
import { getDefaultOrganizationIdForUser } from "@/dal/auth/queries";

if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  !process.env.BETTER_AUTH_SECRET
) {
  throw new Error("BETTER_AUTH_SECRET must be set in production");
}

const resend = new Resend(process.env.RESEND_API_KEY || "re_dummy_key_for_build");
const authOrigins = resolveAuthOrigins();
const parsedMaxOrgs = Number(process.env.QUANTIX_MAX_ORGANIZATIONS);
const organizationLimit =
  Number.isFinite(parsedMaxOrgs) && parsedMaxOrgs >= 1 ? Math.floor(parsedMaxOrgs) : 5;

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: authOrigins.baseURL,
  trustedOrigins: authOrigins.trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg", // or "mysql", "sqlite"
    schema: schema
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      const payload = {
        kind: "password_reset" as const,
        from: "Quantix CD <onboarding@bennymak.best>",
        to: user.email,
        subject: "Reset your password",
        text: `Reset your password by clicking here: ${url}`,
        html: `<p>Reset your password by clicking <a href="${url}">here</a>.</p>`,
      };
      try {
        await inngest.send({ name: "auth/email.send", data: payload });
      } catch (cause) {
        logger.warn("Inngest enqueue failed; falling back to direct Resend send", {
          kind: "password_reset",
          cause,
        });
        await resend.emails.send(payload);
      }
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const customUrl = url.replace("/api/auth/verify-email", "/confirm-email");
      const payload = {
        kind: "verification" as const,
        from: "Quantix CD <onboarding@bennymak.best>",
        to: user.email,
        subject: "Verify your email address",
        text: `Verify your email address by clicking here: ${customUrl}`,
        html: `<p>Verify your email address by clicking <a href="${customUrl}">here</a>.</p>`,
      };
      try {
        await inngest.send({ name: "auth/email.send", data: payload });
      } catch (cause) {
        logger.warn("Inngest enqueue failed; falling back to direct Resend send", {
          kind: "verification",
          cause,
        });
        await resend.emails.send(payload);
      }
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (sessionData) => {
          if (sessionData.activeOrganizationId) return;
          const defaultOrgId = await getDefaultOrganizationIdForUser(
            sessionData.userId,
          );
          if (!defaultOrgId) return;
          return {
            data: {
              ...sessionData,
              activeOrganizationId: defaultOrgId,
            },
          };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles: { owner, admin: adminRole, accountant, staff, platformAdmin },
      creatorRole: "owner",
      allowUserToCreateOrganization: true,
      organizationLimit,
      sendInvitationEmail: async (data) => {
        const inviteLink = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/accept-invitation?invitationId=${data.id}`;
        const { renderInvitationEmailHtml } = await import("@/services/resend/invitation-email-template");
        const html = renderInvitationEmailHtml({
          invitedByName: data.inviter.user.name,
          invitedByEmail: data.inviter.user.email,
          companyName: data.organization.name,
          role: data.role,
          inviteLink,
        });

        const payload = {
          kind: "invitation" as const,
          from: "Quantix ERP <invites@bennymak.best>",
          to: data.email,
          subject: `Invitation to join ${data.organization.name} on Quantix ERP`,
          html,
        };

        try {
          await inngest.send({ name: "auth/email.send", data: payload });
        } catch (cause) {
          logger.warn("Inngest enqueue failed; falling back to direct Resend send", {
            kind: "invitation",
            cause,
          });
          await resend.emails.send(payload);
        }
      },
    }),
    admin(),
    passkey({
      rpID: authOrigins.rpID,
      rpName: authOrigins.rpName,
      ...(authOrigins.passkeyOrigin ? { origin: authOrigins.passkeyOrigin } : {}),
      registration: {
        afterVerification: async ({ verification }) => {
          const authenticatorName = getAuthenticatorName(
            verification.registrationInfo?.aaguid,
          );
          return authenticatorName ? { name: authenticatorName } : undefined;
        },
      },
    }),
    nextCookies(),
  ],
});
