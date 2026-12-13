import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE_NAME,
  type AppLocale,
} from "./config";

async function loadMessages(locale: AppLocale) {
  return (await import(`../../messages/${locale}.json`)).default;
}

export default getRequestConfig(async ({ locale: explicitLocale }) => {
  if (isValidLocale(explicitLocale)) {
    return {
      locale: explicitLocale,
      messages: await loadMessages(explicitLocale),
    };
  }

  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const locale: AppLocale = isValidLocale(cookieLocale)
    ? cookieLocale
    : DEFAULT_LOCALE;

  return {
    locale,
    messages: await loadMessages(locale),
  };
});
