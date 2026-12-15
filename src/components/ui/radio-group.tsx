"use client";

import * as React from "react";
import {
  Radio,
  RadioGroup as UiRadioGroup,
  RadioIndicator,
} from "@ui-sdk/react/radio";
import { cn } from "@/lib/utils";

function RadioGroup<T extends string = string>({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiRadioGroup<T>>, "className"> & {
  className?: string;
}) {
  return (
    <UiRadioGroup<T>
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Radio>, "className" | "children"> & {
  className?: string;
}) {
  return (
    <Radio
      data-slot="radio"
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-[var(--surface-solid-raised)] transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-checked:border-primary data-checked:bg-primary",
        className,
      )}
      {...props}
    >
      <RadioIndicator className="size-1.5 rounded-full bg-primary-foreground transition-transform duration-150 data-starting-style:scale-0 data-ending-style:scale-0" />
    </Radio>
  );
}

function RadioGroupCard({
  value,
  disabled,
  className,
  children,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      data-slot="radio-card"
      className={cn(
        "group relative flex min-h-11 cursor-pointer items-start justify-between gap-3 rounded-xl border border-input bg-[var(--surface-solid-raised)] p-4 text-left transition-all duration-150 select-none hover:border-primary/40 has-data-checked:border-primary/70 has-data-checked:bg-primary/5 has-data-checked:ring-1 has-data-checked:ring-primary/30 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
        className,
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <RadioGroupItem value={value} disabled={disabled} className="mt-0.5" />
    </label>
  );
}

export { RadioGroup, RadioGroupCard, RadioGroupItem };
