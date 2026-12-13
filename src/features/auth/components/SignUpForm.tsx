"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signUpFormSchema, type SignUpFormInput } from "@/lib/validation/auth";
import { useSignUp } from "@/features/auth/hooks/use-sign-up";
import {
  AppleIcon,
  GoogleIcon,
  SIGN_UP_INPUT_CLASS,
  SignUpPasswordFields,
} from "@/features/auth/components/SignUpFormFields";

const LABEL_CLASS =
  "text-xs font-medium uppercase tracking-wider text-muted-foreground";

export default function SignUpForm() {
  const { isPending, error, handleSignUp } = useSignUp();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormInput>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create account
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Get started with your ERP tenant
        </p>
      </div>

      <div className="mb-8 flex flex-col gap-3">
        <button
          type="button"
          className="glass-subtle flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--glass-border)] py-2.5 text-sm font-medium text-foreground transition-all duration-200 hover:-translate-y-px hover:border-primary/30"
        >
          <GoogleIcon />
          Continue with Google
        </button>
        <button
          type="button"
          disabled
          aria-disabled="true"
          title="Coming soon"
          className="glass-subtle flex w-full cursor-not-allowed items-center justify-center gap-3 rounded-xl border border-[var(--glass-border)] py-2.5 text-sm font-medium text-muted-foreground/40 opacity-40"
        >
          <AppleIcon />
          Continue with Apple
        </button>
      </div>

      <div className="mb-8 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--glass-border)]" />
        <span className="text-xs uppercase tracking-wider text-muted-foreground/60">or</span>
        <div className="h-px flex-1 bg-[var(--glass-border)]" />
      </div>

      <form onSubmit={handleSubmit(handleSignUp)} className="space-y-6">
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

        <div className="space-y-1">
          <label htmlFor="name" className={LABEL_CLASS}>Full Name</label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            disabled={isPending}
            {...register("name")}
            className={SIGN_UP_INPUT_CLASS}
            placeholder="John Doe"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {errors.name && <p id="name-error" className="pt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className={LABEL_CLASS}>Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            disabled={isPending}
            {...register("email")}
            className={SIGN_UP_INPUT_CLASS}
            placeholder="name@company.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && <p id="email-error" className="pt-1 text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <SignUpPasswordFields register={register} errors={errors} isPending={isPending} />

        <button
          type="submit"
          disabled={isPending}
          className="glow-sm mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground shadow-[var(--glass-shadow)] transition-all duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
          ) : (
            "Create Account"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary transition-opacity hover:opacity-80">
          Sign In
        </Link>
      </p>
    </div>
  );
}
