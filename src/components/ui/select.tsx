"use client";

import * as React from "react";
import {
  Select as UiSelect,
  SelectContent as UiSelectContent,
  SelectItem as UiSelectItem,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectItemText as UiSelectItemText,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
  type SelectProps as UiSelectProps,
} from "@ui-sdk/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  SelectGroup,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
} from "@/components/ui/select-parts";

function Select<T = string, Multiple extends boolean | undefined = false>(
  props: UiSelectProps<T, Multiple>,
) {
  const [activityEpoch, setActivityEpoch] = React.useState(0);

  // Force a clean remount if React 19 <Activity> hides and restores the route
  React.useLayoutEffect(() => {
    return () => setActivityEpoch((n) => n + 1);
  }, []);

  return <UiSelect<T, Multiple> key={activityEpoch} {...props} />;
}

function SelectValue({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectValue>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectValue
      data-slot="select-value"
      className={cn("flex flex-1 text-left", className)}
      {...props}
    />
  );
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectTrigger>, "className" | "children"> & {
  className?: string;
  children?: React.ReactNode;
  size?: "sm" | "default";
}) {
  return (
    <UiSelectTrigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-xl border border-input bg-[var(--surface-solid-raised)] px-4 py-2.5 text-base whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground/60 data-[size=default]:h-11 data-[size=sm]:h-9 data-[size=sm]:rounded-lg [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
    </UiSelectTrigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectContent>, "className" | "children"> & {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <UiSelectContent
      data-slot="select-content"
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      alignItemWithTrigger={alignItemWithTrigger}
      className={cn(
        "z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className,
      )}
      {...props}
    >
      <SelectScrollUpButton />
      {children}
      <SelectScrollDownButton />
    </UiSelectContent>
  );
}

function SelectItem<T = string>({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectItem<T>>, "className" | "children"> & {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <UiSelectItem
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1.5 pr-8 pl-2 text-base outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <UiSelectItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </UiSelectItemText>
      <UiSelectItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
        <CheckIcon className="pointer-events-none size-4" />
      </UiSelectItemIndicator>
    </UiSelectItem>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
