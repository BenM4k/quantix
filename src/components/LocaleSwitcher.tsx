"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { setLocaleAction } from "@/actions/locale.actions";
import { LOCALES, type AppLocale } from "@/i18n/config";

export function LocaleSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSelect = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    startTransition(async () => {
      const res = await setLocaleAction(nextLocale);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center rounded-lg border border-border/60 bg-background/70 p-0.5 text-xs ${className}`}
    >
      {LOCALES.map((item) => {
        const active = item === locale;
        return (
          <button
            key={item}
            type="button"
            disabled={isPending}
            aria-pressed={active}
            onClick={() => handleSelect(item)}
            className={`px-2 py-1 rounded-md font-semibold uppercase transition-colors cursor-pointer ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
