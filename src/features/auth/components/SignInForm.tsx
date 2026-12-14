"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signInSchema, type SignInInput } from "@/lib/validation/auth";
import { useSignIn } from "@/features/auth/hooks/use-sign-in";
import PasskeySignInButton from "@/features/auth/components/PasskeySignInButton";
import { CallbackLink } from "@/features/auth/components/CallbackLink";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

const inputClass =
  "w-full px-0 py-2.5 bg-transparent border-0 border-b border-[var(--glass-border)] text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors duration-200 text-base disabled:opacity-40";

const labelClass =
  "text-xs font-medium text-muted-foreground uppercase tracking-wider";

export default function SignInForm() {
  const { isPending, serverError, errorCode, handleSignIn } = useSignIn();
  const [showPassword, setShowPassword] = useState(false);
  const needsEmailVerification =
    errorCode === "EMAIL_NOT_VERIFIED" ||
    (serverError ? /verify/i.test(serverError) : false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in to your ERP workspace
        </p>
      </div>

      <PasskeySignInButton />

      <div className="flex items-center gap-3 mb-6">
        <div className="flex-1 h-px bg-[var(--glass-border)]" />
        <span className="text-xs text-muted-foreground/60 uppercase tracking-wider">
          or
        </span>
        <div className="flex-1 h-px bg-[var(--glass-border)]" />
      </div>

      <form onSubmit={handleSubmit(handleSignIn)} noValidate className="space-y-6">
        {serverError && (
          <div role="alert" className="space-y-1 text-xs text-destructive">
            <p>{serverError}</p>
            {needsEmailVerification && (
              <p className="text-muted-foreground">
                Need a new link?{" "}
                <CallbackLink
                  href="/confirm-email"
                  className="font-medium text-primary hover:underline"
                >
                  Resend verification email
                </CallbackLink>
              </p>
            )}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email webauthn"
            disabled={isPending}
            {...register("email")}
            className={inputClass}
            placeholder="name@company.com"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <p
              id="email-error"
              role="alert"
              className="text-xs text-destructive pt-1"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground hover:text-primary transition-colors duration-200"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative flex items-center">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password webauthn"
              disabled={isPending}
              {...register("password")}
              className={`${inputClass} pr-8`}
              placeholder="••••••••"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 text-muted-foreground hover:text-foreground focus:outline-none p-1 cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p
              id="password-error"
              role="alert"
              className="text-xs text-destructive pt-1"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm glow-sm shadow-[var(--glass-shadow)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
        >
          {isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              Signing in…
            </>
          ) : (
            "Sign In"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <CallbackLink
          href="/sign-up"
          className="font-medium text-primary hover:opacity-80 transition-opacity"
        >
          Sign Up
        </CallbackLink>
      </p>
    </div>
  );
}
