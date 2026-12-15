import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import frMessages from "../../messages/fr.json";
import {
  isValidLocale,
  omitNamespaces,
  pickNamespaces,
  resolveLocaleFromAcceptLanguage,
  SCOPED_INTL_NAMESPACES,
  WORKSPACE_INTL_NAMESPACES,
} from "@/i18n/config";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("i18n config & message parity", () => {
  it("validates supported locales and resolves Accept-Language headers", () => {
    expect(isValidLocale("en")).toBe(true);
    expect(isValidLocale("fr")).toBe(true);
    expect(isValidLocale("es")).toBe(false);
    expect(isValidLocale(null)).toBe(false);

    expect(resolveLocaleFromAcceptLanguage("fr-CD,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(resolveLocaleFromAcceptLanguage("en-US,en;q=0.9,fr;q=0.5")).toBe("en");
    expect(resolveLocaleFromAcceptLanguage("es-ES;q=0.9,fr-FR;q=0.7")).toBe("fr");
    expect(resolveLocaleFromAcceptLanguage(null)).toBe("en");
  });

  it("isolates heavy workspace and onboarding namespaces cleanly with omitNamespaces and pickNamespaces", () => {
    const rootMessages = omitNamespaces(enMessages, SCOPED_INTL_NAMESPACES);
    const workspaceMessages = pickNamespaces(
      enMessages,
      WORKSPACE_INTL_NAMESPACES,
    );
    const onboardingMessages = pickNamespaces(enMessages, ["common", "onboarding"]);

    expect(Object.keys(rootMessages).sort()).toEqual([
      "auth",
      "common",
      "landing",
      "nav",
    ]);
    expect(Object.keys(workspaceMessages).sort()).toEqual([
      "accounting",
      "reports",
      "settings",
      "workspace",
    ]);
    expect(Object.keys(onboardingMessages).sort()).toEqual([
      "common",
      "onboarding",
    ]);
  });

  it("maintains strict 1:1 key parity between messages/en.json and messages/fr.json", () => {
    const enKeys = collectLeafKeys(enMessages);
    const frKeys = collectLeafKeys(frMessages);

    expect(frKeys).toEqual(enKeys);
  });
});
