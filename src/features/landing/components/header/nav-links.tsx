"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { LandingNavLink } from "../../lib/landing-nav";

interface NavLinksProps {
  links: ReadonlyArray<LandingNavLink>;
}

/** Indexed desktop navigation with a sliding hairline underline across items. */
export function NavLinks({ links }: NavLinksProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <nav
      aria-label="Primary"
      className="hidden md:flex items-center gap-1"
      onMouseLeave={() => setHovered(null)}
    >
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          onMouseEnter={() => setHovered(link.href)}
          onFocus={() => setHovered(link.href)}
          className="relative inline-flex items-baseline gap-1.5 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:text-foreground"
        >
          <span className="font-mono text-[10px] tracking-widest text-muted-foreground/70">
            {link.index}
          </span>
          <span>{link.label}</span>
          {hovered === link.href ? (
            <motion.span
              layoutId="landing-nav-underline"
              className="absolute inset-x-4 bottom-1 h-px bg-primary"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          ) : null}
        </a>
      ))}
    </nav>
  );
}
