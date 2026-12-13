"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { LandingNavLink } from "../../lib/landing-nav";
import { EASE_OUT_EXPO } from "../animate-on-enter";

interface MobileMenuProps {
  links: ReadonlyArray<LandingNavLink>;
  isLoggedIn: boolean;
  ctaHref: string;
}

/** Full-width hairline mobile drawer with >= 44px touch targets. */
export function MobileMenu({ links, isLoggedIn, ctaHref }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="landing-mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-sm text-foreground transition-colors hover:bg-muted"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            id="landing-mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            className="absolute inset-x-0 top-full border-b border-border bg-background/95 backdrop-blur-md"
          >
            <nav aria-label="Mobile" className="divide-y divide-border">
              {links.map((link, i) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={close}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i + 0.04, ease: EASE_OUT_EXPO }}
                  className="flex min-h-12 items-center justify-between px-5 py-3 text-base font-medium text-foreground hover:bg-muted/50"
                >
                  <span>{link.label}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {link.index}
                  </span>
                </motion.a>
              ))}
            </nav>
            <div className="flex items-center justify-between border-t border-border px-5 py-3">
              <LocaleSwitcher />
              <ThemeToggle />
            </div>
            <div className="grid gap-2 border-t border-border px-5 py-4">
              {isLoggedIn ? null : (
                <Link
                  href="/sign-in"
                  onClick={close}
                  className="flex h-12 items-center justify-center rounded-sm border border-border text-base font-medium text-foreground"
                >
                  Sign in
                </Link>
              )}
              <Link
                href={ctaHref}
                onClick={close}
                className="flex h-12 items-center justify-center rounded-sm bg-primary text-base font-medium text-primary-foreground"
              >
                {isLoggedIn ? "Go to app" : "Start free"}
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
