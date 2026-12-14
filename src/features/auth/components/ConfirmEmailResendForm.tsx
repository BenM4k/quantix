"use client";

import { useState, useTransition } from "react";
import { authClient } from "@/services/better-auth/auth-client";
import { Loader2 } from "lucide-react";

const INPUT_CLASS =
  "w-full px-0 py-2.5 bg-transparent border-0 border-b border-[var(--glass-border)] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors duration-200 text-base disabled:opacity-40";

const LABEL_CLASS =
  "text-xs font-medium text-muted-foreground uppercase tracking-wider";

export function ConfirmEmailResendForm({
  initialEmail,
  callbackTarget,
}: {
  initialEmail: string;
  callbackTarget: string;
}) {
  const [resendEmail, setResendEmail] = useState(initialEmail);
  const [isPending, startTransition] = useTransition();
  const [resendStatus, setResendStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleResend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return;

    setResendStatus(null);
    startTransition(async () => {
      const { error: resendErr } = await authClient.sendVerificationEmail({
        email: resendEmail,
        callbackURL: `${window.location.origin}${callbackTarget}`,
      });

      if (resendErr) {
        setResendStatus({
          type: "error",
          message: resendErr.message || "Failed to send verification email.",
        });
      } else {
        setResendStatus({
          type: "success",
          message:
            "Verification email sent successfully! Please check your inbox.",
        });
      }
    });
  };

  return (
    <form onSubmit={handleResend} className="space-y-6">
      {resendStatus && (
        <p
          role="alert"
          className={`text-xs ${
            resendStatus.type === "success" ? "text-green-500" : "text-destructive"
          }`}
        >
          {resendStatus.message}
        </p>
      )}

      <div className="space-y-1">
        <label htmlFor="email" className={LABEL_CLASS}>
          Resend Verification Link
        </label>
        <input
          id="email"
          type="email"
          required
          disabled={isPending}
          value={resendEmail}
          onChange={(e) => setResendEmail(e.target.value)}
          className={INPUT_CLASS}
          placeholder="name@company.com"
        />
      </div>

      <button
        type="submit"
        disabled={isPending || !resendEmail}
        className="w-full py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm glow-sm shadow-[var(--glass-shadow)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sending...
          </>
        ) : (
          "Send Verification Email"
        )}
      </button>
    </form>
  );
}
