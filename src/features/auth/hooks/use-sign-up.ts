import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signUpAction } from "@/app/api/auth/[...all]/actions/auth.actions";
import { type SignUpFormInput } from "@/lib/validation/auth";
import { getSafeCallbackUrl } from "@/features/auth/utils/safe-callback";

export function useSignUp() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSignUp = ({ name, email, password }: SignUpFormInput) => {
    setError(null);
    startTransition(async () => {
      const res = await signUpAction({ name, email, password });
      if (!res.ok) {
        setError(res.error.message);
      } else {
        router.push(getSafeCallbackUrl("/onboarding"));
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
