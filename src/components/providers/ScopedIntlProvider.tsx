import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import {
  pickNamespaces,
  WORKSPACE_INTL_NAMESPACES,
} from "@/i18n/config";

export async function ScopedIntlProvider({
  children,
  namespaces = WORKSPACE_INTL_NAMESPACES,
}: {
  children: ReactNode;
  namespaces?: readonly string[];
}) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const scopedMessages = pickNamespaces(
    messages as Record<string, unknown>,
    namespaces,
  );

  return (
    <NextIntlClientProvider locale={locale} messages={scopedMessages}>
      {children}
    </NextIntlClientProvider>
  );
}
