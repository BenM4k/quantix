"use client";

import * as React from "react";
import {
  Tooltip as UiTooltip,
  TooltipArrow as UiTooltipArrow,
  TooltipContent as UiTooltipContent,
  TooltipTrigger as UiTooltipTrigger,
  type TooltipProps as UiTooltipProps,
} from "@ui-sdk/react/tooltip";

import { cn } from "@/lib/utils";

function TooltipProvider({
  children,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return <>{children}</>;
}

function Tooltip({ delay = 0, ...props }: UiTooltipProps) {
  return <UiTooltip delay={delay} {...props} />;
}

function TooltipTrigger({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiTooltipTrigger>, "className"> & {
  className?: string;
}) {
  return (
    <UiTooltipTrigger
      data-slot="tooltip-trigger"
      className={cn(className)}
      {...props}
    />
  );
}

function TooltipContent({
  className,
  sideOffset = 6,
  side = "top",
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: Omit<React.ComponentProps<typeof UiTooltipContent>, "className" | "children"> & {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <UiTooltipContent
      data-slot="tooltip-content"
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      className={cn(
        "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 rounded-md px-3 py-1.5 text-xs bg-foreground text-background z-50 w-fit max-w-xs shadow-md",
        className,
      )}
      {...props}
    >
      {children}
      <UiTooltipArrow className="fill-foreground size-2.5 rotate-45 rounded-[2px] bg-foreground" />
    </UiTooltipContent>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
