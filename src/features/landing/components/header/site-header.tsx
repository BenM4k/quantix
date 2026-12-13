"use client";

import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LANDING_NAV_LINKS, getPrimaryCtaHref } from "../../lib/landing-nav";
import { EASE_OUT_EXPO } from "../animate-on-enter";
import { QuantixLogo } from "../quantix-logo";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

interface SiteHeaderProps {
  isLoggedIn: boolean;
  activeOrganizationId?: string | null;
}

/** Full-width architectural header with hairline scroll-progress bar. */
export function SiteHeader({ isLoggedIn, activeOrganizationId }: SiteHeaderProps) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 32 });
  const ctaHref = getPrimaryCtaHref(isLoggedIn, activeOrganizationId);

  return (
    <motion.header
      initial={reduced ? false : { y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
      className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md"
    >
      <div className="flex h-16 w-full items-center justify-between px-5 sm:px-10 lg:px-14">
        <QuantixLogo iconSize="sm" />
        <NavLinks links={LANDING_NAV_LINKS} />
        <div className="flex items-center gap-2">
          <LocaleSwitcher className="hidden lg:inline-flex" />
          <ThemeToggle className="hidden sm:inline-flex" />
          {isLoggedIn ? null : (
            <Link
              href="/sign-in"
              className="hidden sm:inline-flex h-9 items-center px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
          )}
          <Link
            href={ctaHref}
            className="landing-shimmer hidden sm:inline-flex h-9 items-center rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
          >
            {isLoggedIn ? "Go to app" : "Start free"}
          </Link>
          <MobileMenu
            links={LANDING_NAV_LINKS}
            isLoggedIn={isLoggedIn}
            ctaHref={ctaHref}
          />
        </div>
      </div>
      <motion.div
        aria-hidden="true"
        style={reduced ? { scaleX: 0 } : { scaleX: progress }}
        className="h-0.5 w-full origin-left bg-primary"
      />
    </motion.header>
  );
}
