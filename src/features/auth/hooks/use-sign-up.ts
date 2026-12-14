import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signUpAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { type SignUpFormInput } from "@/lib/validation/auth";
import { normalizeSafeCallback } from "@/features/auth/utils/safe-callback";

export function useSignUp() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSignUp = ({ name, email, password }: SignUpFormInput) => {
    setError(null);
    const rawCallback =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("callback")
        : null;
    const safeCallback = normalizeSafeCallback(rawCallback);

    startTransition(async () => {
      const res = await signUpAction({
        name,
        email,
        password,
        ...(safeCallback ? { callbackURL: safeCallback } : {}),
      });
      if (!res.ok) {
        setError(res.error.message);
      } else {
        const query = new URLSearchParams({ email });
        if (safeCallback) {
          query.set("callback", safeCallback);
        }
        router.push(`/confirm-email?${query.toString()}`);
        router.refresh();
      }
    });
  };

  return {
    isPending,
    error,
    handleSignUp,
  };
}
