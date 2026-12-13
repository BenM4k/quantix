import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import {
  omitNamespaces,
  WORKSPACE_INTL_NAMESPACES,
} from "@/i18n/config";

export async function RootIntlProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const rootMessages = omitNamespaces(
    messages as Record<string, unknown>,
    WORKSPACE_INTL_NAMESPACES,
  );

  return (
    <NextIntlClientProvider locale={locale} messages={rootMessages}>
      {children}
    </NextIntlClientProvider>
  );
}
