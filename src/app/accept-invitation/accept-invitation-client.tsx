"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/services/better-auth/auth-client";
import { signOutAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

interface AcceptInvitationClientProps {
  invitationId: string;
}

export function AcceptInvitationClient({ invitationId }: AcceptInvitationClientProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = React.useState<string>("");
  const [organizationName, setOrganizationName] = React.useState<string>("the organization");
  const [isSwitchingAccount, startSwitchTransition] = React.useTransition();
  const processedRef = React.useRef<string | null>(null);
  const isMountedRef = React.useRef(true);

  const callbackUrl = `/accept-invitation?invitationId=${encodeURIComponent(invitationId)}`;

  React.useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  React.useEffect(() => {
    if (processedRef.current === invitationId) return;
    processedRef.current = invitationId;

    async function processInvitation() {
      try {
        const sessionRes = await authClient.getSession();
        const sessionUser = sessionRes?.data?.user;

        if (!sessionUser) {
          router.replace(`/sign-in?callback=${encodeURIComponent(callbackUrl)}`);
          return;
        }

        const getInvRes = await authClient.organization.getInvitation({
          query: { id: invitationId },
        });

        if (getInvRes.error || !getInvRes.data) {
          if (!isMountedRef.current) return;
          const errCode = (getInvRes.error as { code?: string } | null)?.code;
          const errStatus = (getInvRes.error as { status?: number } | null)?.status;
          const isMismatch =
            errCode === "YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION" ||
            errStatus === 403;

          setStatus("error");
          setErrorMessage(
            isMismatch
              ? `You are currently signed in as "${sessionUser.email}", which does not match this invitation's email address. Sign out and sign in with the invited account.`
              : getInvRes.error?.message ||
                  "This invitation is invalid, has expired, or was already revoked.",
          );
          return;
        }

        const inv = getInvRes.data;
        if (isMountedRef.current && inv.organizationName) {
          setOrganizationName(inv.organizationName);
        }

        if (sessionUser.email.toLowerCase() !== inv.email.toLowerCase()) {
          if (isMountedRef.current) {
            setStatus("error");
            setErrorMessage(
              `You are currently signed in as "${sessionUser.email}", but this invitation was sent to "${inv.email}". Sign in with the invited email address to join.`,
            );
          }
          return;
        }

        const acceptRes = await authClient.organization.acceptInvitation({
          invitationId,
        });

        if (acceptRes.error) {
          if (isMountedRef.current) {
            setStatus("error");
            setErrorMessage(
              acceptRes.error.message || "Failed to accept the organization invitation.",
            );
          }
          return;
        }

        if (inv.organizationId) {
          await authClient.organization.setActive({
            organizationId: inv.organizationId,
          });
        }

        if (isMountedRef.current) {
          setStatus("success");
          setTimeout(() => {
            router.push("/app");
            router.refresh();
          }, 1500);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setStatus("error");
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "An unexpected error occurred while processing your invitation.",
          );
        }
      }
    }

    void processInvitation();
  }, [invitationId, callbackUrl, router]);

  const handleSwitchAccount = () => {
    startSwitchTransition(async () => {
      await signOutAction();
      router.push(`/sign-in?callback=${encodeURIComponent(callbackUrl)}`);
      router.refresh();
    });
  };

  return (
    <div className="w-full max-w-md bg-card/80 backdrop-blur-xl border border-border/80 rounded-3xl p-8 shadow-2xl relative z-10 text-center space-y-6">
      <div className="flex flex-col items-center gap-2">
        <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground font-black text-2xl shadow-lg">
          Q
        </div>
        <h1 className="text-xl font-extrabold text-foreground tracking-tight">Quantix ERP</h1>
      </div>

      {status === "loading" && (
        <div className="py-8 space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">Processing Invitation...</h2>
            <p className="text-xs text-muted-foreground">
              Authenticating and joining organization...
            </p>
          </div>
        </div>
      )}

      {status === "success" && (
        <div className="py-6 space-y-4 animate-in fade-in zoom-in-95">
          <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground">Invitation Accepted!</h2>
            <p className="text-xs text-muted-foreground">
              Welcome to <strong className="text-foreground">{organizationName}</strong>. Redirecting you to your workspace...
            </p>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="py-4 space-y-5 animate-in fade-in zoom-in-95">
          <div className="w-12 h-12 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-foreground">Unable to Join Organization</h2>
            <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 p-3.5 rounded-xl border border-border/40">
              {errorMessage}
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button
              onClick={handleSwitchAccount}
              disabled={isSwitchingAccount}
              className="w-full"
            >
              {isSwitchingAccount ? "Signing Out..." : "Sign In with Different Account"}
            </Button>
            <Button variant="outline" onClick={() => router.push("/")} className="w-full">
              Return to Home
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
