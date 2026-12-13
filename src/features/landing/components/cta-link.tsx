import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { KineticText } from "./kinetic-text";

interface CtaLinkProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "inverse";
  size?: "md" | "lg";
  withArrow?: boolean;
  className?: string;
}

const variants = {
  primary:
    "landing-shimmer bg-primary text-primary-foreground shadow-sm shadow-primary/20 hover:bg-primary/90",
  secondary:
    "border border-border bg-transparent text-foreground hover:border-foreground/50 hover:bg-card/50",
  inverse:
    "landing-shimmer bg-white text-neutral-900 hover:bg-neutral-100",
} as const;

const sizes = {
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
} as const;

/** Sharp architectural CTA link with kinetic text roll and sliding arrow. */
export function CtaLink({
  href,
  children,
  variant = "primary",
  size = "md",
  withArrow = false,
  className,
}: CtaLinkProps) {
  const isInternal = href.startsWith("/");
  const classes = cn(
    "group inline-flex items-center justify-center gap-2.5 rounded-sm font-medium tracking-tight transition-all duration-300 ease-out active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    variants[variant],
    sizes[size],
    className,
  );
  const content = (
    <>
      <KineticText>{children}</KineticText>
      {withArrow ? (
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform duration-300 group-hover:translate-x-1"
        />
      ) : null}
    </>
  );

  if (isInternal) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <a href={href} className={classes}>
      {content}
    </a>
  );
}
