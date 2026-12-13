import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface KineticTextProps {
  children: ReactNode;
  className?: string;
}

/**
 * Dual-track vertical text roll triggered by a parent `.group:hover`.
 * Pure CSS transform with zero layout shift and automatic reduced-motion opt-out.
 */
export function KineticText({ children, className }: KineticTextProps) {
  return (
    <span className={cn("relative inline-flex overflow-hidden", className)}>
      <span className="inline-block transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-full motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 inline-block translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 motion-reduce:hidden"
      >
        {children}
      </span>
    </span>
  );
}
