"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/** Oversized editorial display wordmark anchored at the bottom of the footer. */
export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [36, 0]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="overflow-hidden border-t border-border/60 pt-6 pb-2"
    >
      <motion.div
        style={reduced ? undefined : { y }}
        className="w-full px-2 text-center sm:px-4"
      >
        <span className="block select-none font-serif text-[clamp(4.5rem,20vw,22rem)] leading-[0.82] tracking-tighter text-foreground/[0.045] dark:text-foreground/[0.06]">
          QUANTIX
        </span>
      </motion.div>
    </div>
  );
}
