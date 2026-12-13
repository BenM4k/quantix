"use server";

import { cookies } from "next/headers";
import { Err, Ok, type Result } from "@/lib/server-utils";
import {
  isValidLocale,
  LOCALE_COOKIE_NAME,
  type AppLocale,
} from "@/i18n/config";

export async function setLocaleAction(
  rawLocale: string,
): Promise<Result<{ locale: AppLocale }, { code: string; message: string }>> {
  if (!isValidLocale(rawLocale)) {
    return Err({
      code: "INVALID_LOCALE",
      message: "Unsupported locale",
    });
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, rawLocale, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  return Ok({ locale: rawLocale });
}
