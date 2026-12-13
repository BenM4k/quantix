"use client";

import * as React from "react";
import { Textarea as UiTextarea } from "@ui-sdk/react/textarea";

import { cn } from "@/lib/utils";

type UiTextareaProps = React.ComponentProps<typeof UiTextarea>;

type TextareaProps = Omit<
  UiTextareaProps,
  "className" | "value" | "defaultValue"
> & {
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

function Textarea({
  className,
  value,
  defaultValue,
  ...props
}: TextareaProps) {
  return (
    <UiTextarea
      data-slot="textarea"
      value={toStringValue(value)}
      defaultValue={toStringValue(defaultValue)}
      className={cn(
        "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 rounded-lg border bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:ring-3 aria-invalid:ring-3 md:text-sm placeholder:text-muted-foreground flex field-sizing-content min-h-16 w-full outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
