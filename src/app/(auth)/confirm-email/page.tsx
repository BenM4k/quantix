"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { authClient } from "@/services/better-auth/auth-client";
import { normalizeSafeCallback } from "@/features/auth/utils/safe-callback";
import { CallbackLink } from "@/features/auth/components/CallbackLink";
import { ConfirmEmailResendForm } from "@/features/auth/components/ConfirmEmailResendForm";

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const initialEmail = searchParams.get("email") ?? "";
  const target = normalizeSafeCallback(
    searchParams.get("callbackURL") ?? searchParams.get("callback"),
    "/app/dashboard",
  );

  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error">(
    token ? "verifying" : "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const verifiedTokenRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!token || verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    void authClient.verifyEmail(
      { query: { token } },
      {
        onSuccess: () => {
          if (!isMountedRef.current) return;
          setStatus("success");
          setTimeout(() => {
            router.push(target);
            router.refresh();
          }, 2000);
        },
        onError: (ctx) => {
          if (!isMountedRef.current) return;
          setError(
            ctx.error.message ||
              "Failed to verify email. The link may have expired.",
          );
          setStatus("error");
        },
      },
    );
  }, [token, target, router]);

  if (status === "verifying") {
    return (
      <div className="w-full max-w-sm flex flex-col items-center text-center py-6">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <h1 className="text-xl font-bold text-foreground mb-2">
          Verifying your email
        </h1>
        <p className="text-sm text-muted-foreground font-light">
          Please wait while we confirm your email credentials...
        </p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="w-full max-w-sm flex flex-col items-center text-center py-6">
        <CheckCircle2 className="w-12 h-12 text-green-500 mb-4" />
        <h1 className="text-xl font-bold text-foreground mb-2">
          Email Verified!
        </h1>
        <p className="text-sm text-muted-foreground font-light mb-6">
          Your account is now active. Redirecting you forward...
        </p>
        <Link
          href={target}
          className="w-full py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm glow-sm shadow-[var(--glass-shadow)] transition-all duration-200 flex items-center justify-center"
        >
          Continue
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col items-center text-center mb-8">
        {error ? (
          <XCircle className="w-12 h-12 text-destructive mb-4" />
        ) : (
          <Mail className="w-12 h-12 text-primary mb-4" />
        )}
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {error ? "Verification Failed" : "Check your email"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground font-light">
          {error
            ? error
            : initialEmail
              ? `We sent a verification link to ${initialEmail}. Click the link in your inbox to activate your account.`
              : "Please check your inbox for a verification email to activate your account."}
        </p>
      </div>

      <ConfirmEmailResendForm
        initialEmail={initialEmail}
        callbackTarget={target}
      />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already verified?{" "}
        <CallbackLink
          href="/sign-in"
          className="font-medium text-primary hover:opacity-80 transition-opacity"
        >
          Sign In
        </CallbackLink>
      </p>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-sm flex flex-col items-center text-center py-6">
          <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Loading</h1>
        </div>
      }
    >
      <ConfirmEmailContent />
    </Suspense>
  );
}
