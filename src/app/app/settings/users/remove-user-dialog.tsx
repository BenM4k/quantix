"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface RemoveUserDialogProps {
  open: boolean;
  userName: string;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RemoveUserDialog({
  open,
  userName,
  isPending,
  onConfirm,
  onCancel,
}: RemoveUserDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isPending) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent className="max-w-md rounded-3xl p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Remove {userName}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This revokes the user&apos;s organization membership and workspace
            access immediately.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            data-agent-confirm="Remove Team Member"
            onClick={onConfirm}
          >
            {isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Remove Team Member
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

