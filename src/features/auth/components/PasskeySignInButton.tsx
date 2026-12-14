"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { authClient } from "@/services/better-auth/auth-client";
import { getSafeCallbackUrl } from "@/features/auth/utils/safe-callback";

export default function PasskeySignInButton() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePasskeySignIn = () => {
    setErrorMessage(null);
    startTransition(async () => {
      const { error } = await authClient.signIn.passkey();
      if (error) {
        const code = "code" in error ? error.code : undefined;
        if (code === "AUTH_CANCELLED" || code === "ERROR_CEREMONY_ABORTED") {
          return;
        }
        setErrorMessage(error.message || "Passkey authentication failed.");
        return;
      }

      router.push(getSafeCallbackUrl("/app/dashboard"));
      router.refresh();
    });
  };

  return (
    <div className="space-y-2 mb-6">
      <button
        type="button"
        onClick={handlePasskeySignIn}
        disabled={isPending}
        className="flex items-center justify-center gap-2.5 w-full py-2.5 rounded-xl glass-subtle border border-[var(--glass-border)] hover:border-primary/40 text-foreground text-sm font-medium transition-all duration-200 hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <KeyRound className="w-4 h-4 text-primary" />
        )}
        <span>{isPending ? "Verifying passkey..." : "Sign in with Passkey"}</span>
      </button>

      {errorMessage && (
        <p role="alert" className="text-xs text-destructive text-center">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
