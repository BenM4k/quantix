"use client";

import * as React from "react";
import { HelpCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getFieldTooltipText } from "@/components/ui/field-tooltips";

function FieldLabel({
  className,
  children,
  id,
  htmlFor,
  ...props
}: Omit<React.ComponentProps<typeof Label>, "children"> & {
  children?: React.ReactNode;
}) {
  const tooltipText = getFieldTooltipText(children, htmlFor || id);

  return (
    <div className="mb-2 flex w-fit items-center gap-1.5">
      <Label
        data-slot="field-label"
        htmlFor={htmlFor}
        id={id}
        className={cn(
          "group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </Label>
      <Tooltip>
        <TooltipTrigger
          type="button"
          className="inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground/70 transition-colors hover:text-foreground focus:outline-hidden"
          tabIndex={-1}
          aria-label="Field information"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode;
}) {
  return (
    <div
      data-slot="field-separator"
      data-content={Boolean(children)}
      className={cn("relative -my-2 h-5 text-sm", className)}
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      )}
    </div>
  );
}

function FieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<"div"> & {
  errors?: Array<{ message?: string } | undefined>;
}) {
  const uniqueErrors = errors?.length
    ? [...new Map(errors.map((error) => [error?.message, error])).values()]
    : [];

  let content: React.ReactNode = children ?? null;
  if (!content && uniqueErrors.length === 1) {
    content = uniqueErrors[0]?.message ?? null;
  } else if (!content && uniqueErrors.length > 1) {
    content = (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>,
        )}
      </ul>
    );
  }

  if (!content) {
    return null;
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn("text-sm font-normal text-destructive", className)}
      {...props}
    >
      {content}
    </div>
  );
}

export { FieldError, FieldLabel, FieldSeparator };
