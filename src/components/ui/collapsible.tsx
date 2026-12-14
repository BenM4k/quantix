"use client";

import * as React from "react";
import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/react/collapsible";

import { cn } from "@/lib/utils";

function Collapsible({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiCollapsible>, "className"> & {
  className?: string;
}) {
  return (
    <UiCollapsible
      data-slot="collapsible"
      className={cn(className)}
      {...props}
    />
  );
}

function CollapsibleTrigger({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiCollapsibleTrigger>, "className"> & {
  className?: string;
}) {
  return (
    <UiCollapsibleTrigger
      data-slot="collapsible-trigger"
      className={cn(className)}
      {...props}
    />
  );
}

function CollapsiblePanel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiCollapsiblePanel>, "className"> & {
  className?: string;
}) {
  return (
    <UiCollapsiblePanel
      data-slot="collapsible-panel"
      className={cn(
        "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-starting-style:h-0 data-starting-style:opacity-0 data-ending-style:h-0 data-ending-style:opacity-0 motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

export { Collapsible, CollapsiblePanel, CollapsibleTrigger };
