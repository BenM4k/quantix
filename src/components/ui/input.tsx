"use client";

import * as React from "react";
import { Input as UiInput } from "@ui-sdk/react/input";

import { cn } from "@/lib/utils";

type UiInputProps = React.ComponentProps<typeof UiInput>;

type InputProps = Omit<UiInputProps, "className" | "value" | "defaultValue"> & {
  className?: string;
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
};

function toStringValue(
  raw: string | number | readonly string[] | undefined,
): string | undefined {
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw.join(",") : String(raw);
}

function Input({
  className,
  type,
  value,
  defaultValue,
  ...props
}: InputProps) {
  return (
    <UiInput
      type={type}
      data-slot="input"
      value={toStringValue(value)}
      defaultValue={toStringValue(defaultValue)}
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-input bg-[var(--surface-solid-raised)] px-4 py-2.5 text-base transition-all duration-150 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
