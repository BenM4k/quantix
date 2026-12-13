"use client";

import * as React from "react";
import { KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { authClient } from "@/services/better-auth/auth-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function PasskeysSection() {
  const { data: passkeys, isPending: isLoading, error: listError, refetch } =
    authClient.useListPasskeys();

  const [label, setLabel] = React.useState("");
  const [isAdding, startAddTransition] = React.useTransition();
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const handleAddPasskey = (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const trimmedName = label.trim() || undefined;

    startAddTransition(async () => {
      const { error } = await authClient.passkey.addPasskey({
        name: trimmedName,
      });

      if (error) {
        const code = "code" in error ? error.code : undefined;
        if (code === "ERROR_CEREMONY_ABORTED" || code === "REGISTRATION_CANCELLED") {
          return;
        }
        setActionError(error.message || "Could not register passkey.");
        return;
      }

      setLabel("");
      await refetch();
    });
  };

  const handleDeletePasskey = async (id: string) => {
    setActionError(null);
    setDeletingId(id);
    try {
      const { error } = await authClient.passkey.deletePasskey({ id });
      if (error) {
        setActionError(error.message || "Could not remove passkey.");
        return;
      }
      await refetch();
    } finally {
      setDeletingId(null);
    }
  };

  const items = passkeys ?? [];

  return (
    <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-6 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/40 pb-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <span>Passkeys</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Sign in faster and more securely using device biometrics or hardware security keys.
          </p>
        </div>

        <form onSubmit={handleAddPasskey} className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            disabled={isAdding}
            placeholder="Device name (optional)"
            aria-label="Passkey device label"
            className="h-9 flex-1 sm:w-44 rounded-lg border border-border bg-background/60 px-3 text-base sm:text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
          />
          <Button type="submit" size="sm" disabled={isAdding} className="shrink-0 gap-1.5">
            {isAdding ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>Add Passkey</span>
          </Button>
        </form>
      </div>

      {(actionError || listError) && (
        <div
          role="alert"
          className="p-3 rounded-xl text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20"
        >
          {actionError || listError?.message || "Failed to load passkeys."}
        </div>
      )}

      {isLoading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading registered passkeys...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-border/60 rounded-xl bg-muted/20">
          <p className="text-sm font-medium text-foreground">No passkeys registered</p>
          <p className="text-xs text-muted-foreground mt-1">
            Add a passkey above to enable passwordless biometric sign-in.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/40">
          {items.map((pk) => {
            const createdLabel = pk.createdAt
              ? new Date(pk.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "Recently";

            return (
              <div
                key={pk.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {pk.name || "Passkey"}
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {pk.deviceType}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Added {createdLabel}</p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={deletingId === pk.id}
                  onClick={() => handleDeletePasskey(pk.id)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
                >
                  {deletingId === pk.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>Remove</span>
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
