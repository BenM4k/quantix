"use client";

import { useState } from "react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import type { SignUpFormInput } from "@/lib/validation/auth";

export const SIGN_UP_INPUT_CLASS =
  "w-full border-0 border-b border-[var(--glass-border)] bg-transparent px-0 py-2.5 text-base text-foreground transition-colors duration-200 placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none disabled:opacity-40";

const LABEL_CLASS =
  "text-xs font-medium uppercase tracking-wider text-muted-foreground";

export function SignUpPasswordFields({
  register,
  errors,
  isPending,
}: {
  register: UseFormRegister<SignUpFormInput>;
  errors: FieldErrors<SignUpFormInput>;
  isPending: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor="password" className={LABEL_CLASS}>Password</label>
        <div className="relative flex items-center">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isPending}
            {...register("password")}
            className={`${SIGN_UP_INPUT_CLASS} pr-8`}
            placeholder="Min. 8 chars"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-0 cursor-pointer p-1 text-muted-foreground hover:text-foreground focus:outline-none"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        {errors.password && (
          <p id="password-error" className="pt-1 text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="confirmPassword" className={LABEL_CLASS}>Confirm</label>
        <div className="relative flex items-center">
          <input
            id="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            disabled={isPending}
            {...register("confirmPassword")}
            className={`${SIGN_UP_INPUT_CLASS} pr-8`}
            placeholder="••••••••"
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "confirm-error" : undefined}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((prev) => !prev)}
            className="absolute right-0 cursor-pointer p-1 text-muted-foreground hover:text-foreground focus:outline-none"
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
          >
            {showConfirm ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p id="confirm-error" className="pt-1 text-xs text-destructive">{errors.confirmPassword.message}</p>
        )}
      </div>
    </div>
  );
}
