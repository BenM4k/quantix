import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signInAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { type SignInInput } from "@/lib/validation/auth";
import { getSafeCallbackUrl } from "@/features/auth/utils/safe-callback";

export function useSignIn() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const handleSignIn = (data: SignInInput) => {
    setServerError(null);
    setErrorCode(null);
    startTransition(async () => {
      const res = await signInAction(data);
      if (!res.ok) {
        setServerError(res.error.message);
        setErrorCode(res.error.code);
      } else {
        router.push(getSafeCallbackUrl("/app/dashboard"));
        router.refresh();
      }
    });
  };

  return {
    isPending,
    serverError,
    errorCode,
    handleSignIn,
  };
}
