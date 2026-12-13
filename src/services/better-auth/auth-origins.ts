import "server-only";

export interface AuthOriginsConfig {
  baseURL: string;
  rpID: string;
  rpName: string;
  trustedOrigins: string[];
  passkeyOrigin?: string[];
}

function isLocalOrIpHost(hostname: string): boolean {
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") {
    return true;
  }
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
}

function normalizeUrlOrigin(rawUrl: string): string | null {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return null;

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

/**
 * Resolves Better Auth baseURL, WebAuthn rpID (stripping any leading `www.`),
 * trustedOrigins, and production passkey origins from environment configuration.
 */
export function resolveAuthOrigins(
  env: NodeJS.ProcessEnv = process.env,
): AuthOriginsConfig {
  const rawBase =
    env.BETTER_AUTH_URL ||
    env.NEXT_PUBLIC_APP_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//, "")}`
      : "http://localhost:3000");

  const baseURL = rawBase.trim().replace(/\/+$/, "") || "http://localhost:3000";

  let parsedBase: URL;
  try {
    parsedBase = new URL(baseURL);
  } catch {
    parsedBase = new URL("http://localhost:3000");
  }

  const normalizedHostname = parsedBase.hostname.toLowerCase();
  const rpID = normalizedHostname.replace(/^www\./i, "") || "localhost";
  const portSuffix = parsedBase.port ? `:${parsedBase.port}` : "";

  const exactOrigins = new Set<string>();
  exactOrigins.add(parsedBase.origin);

  if (!isLocalOrIpHost(rpID)) {
    exactOrigins.add(`${parsedBase.protocol}//${rpID}${portSuffix}`);
    exactOrigins.add(`${parsedBase.protocol}//www.${rpID}${portSuffix}`);
  }

  if (env.VERCEL_URL) {
    const vercelOrigin = normalizeUrlOrigin(env.VERCEL_URL);
    if (vercelOrigin) exactOrigins.add(vercelOrigin);
  }

  if (env.VERCEL_BRANCH_URL) {
    const branchOrigin = normalizeUrlOrigin(env.VERCEL_BRANCH_URL);
    if (branchOrigin) exactOrigins.add(branchOrigin);
  }

  if (env.BETTER_AUTH_TRUSTED_ORIGINS) {
    for (const candidate of env.BETTER_AUTH_TRUSTED_ORIGINS.split(",")) {
      const origin = normalizeUrlOrigin(candidate);
      if (origin) exactOrigins.add(origin);
    }
  }

  const isProduction = env.NODE_ENV === "production";
  const exactOriginList = Array.from(exactOrigins);
  const trustedOrigins = isProduction
    ? exactOriginList
    : Array.from(
        new Set([...exactOriginList, "http://localhost:*", "http://127.0.0.1:*"]),
      );

  return {
    baseURL: parsedBase.origin,
    rpID,
    rpName: "Quantix",
    trustedOrigins,
    passkeyOrigin: isProduction ? exactOriginList : undefined,
  };
}
