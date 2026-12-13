"use client";

import * as React from "react";
import {
  SelectGroup as UiSelectGroup,
  SelectGroupLabel as UiSelectGroupLabel,
  SelectScrollDownArrow as UiSelectScrollDownArrow,
  SelectScrollUpArrow as UiSelectScrollUpArrow,
  SelectSeparator as UiSelectSeparator,
} from "@ui-sdk/react/select";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";

function SelectGroup({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectGroup>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectGroup
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  );
}

function SelectLabel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectGroupLabel>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectGroupLabel
      data-slot="select-label"
      className={cn("px-1.5 py-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function SelectSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectSeparator>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectSeparator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectScrollUpArrow>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon />
    </UiSelectScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectScrollDownArrow>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon />
    </UiSelectScrollDownArrow>
  );
}

export {
  SelectGroup,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
};
