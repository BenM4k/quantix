"use client";

import * as React from "react";
import {
  AlertDialog as UiAlertDialog,
  AlertDialogBackdrop as UiAlertDialogBackdrop,
  AlertDialogClose as UiAlertDialogClose,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialogTitle as UiAlertDialogTitle,
  AlertDialogTrigger as UiAlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import type { VariantProps } from "class-variance-authority";

function AlertDialog(props: React.ComponentProps<typeof UiAlertDialog>) {
  return <UiAlertDialog {...props} />;
}

function AlertDialogTrigger(
  props: React.ComponentProps<typeof UiAlertDialogTrigger>,
) {
  return <UiAlertDialogTrigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogBackdrop({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogBackdrop>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogBackdrop
      data-slot="alert-dialog-backdrop"
      className={cn(
        "fixed inset-0 z-50 bg-black/45 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogContent>, "className"> & {
  className?: string;
}) {
  return (
    <>
      <AlertDialogBackdrop />
      <UiAlertDialogContent
        data-slot="alert-dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-border bg-background p-5 text-sm shadow-lg outline-none sm:max-w-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className,
        )}
        {...props}
      >
        {children}
      </UiAlertDialogContent>
    </>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-1.5 text-left", className)}
      {...props}
    />
  );
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogTitle>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogTitle
      data-slot="alert-dialog-title"
      className={cn("text-base font-semibold leading-tight", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogDescription>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogDescription
      data-slot="alert-dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogClose>, "className"> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
  }) {
  return (
    <UiAlertDialogClose
      data-slot="alert-dialog-cancel"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

function AlertDialogAction({
  className,
  variant = "destructive",
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogClose>, "className"> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
  }) {
  return (
    <UiAlertDialogClose
      data-slot="alert-dialog-action"
      value="confirm"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBackdrop,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
};
