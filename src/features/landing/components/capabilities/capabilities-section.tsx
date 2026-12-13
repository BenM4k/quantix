"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimateOnEnter, EASE_OUT_EXPO } from "../animate-on-enter";
import { CAPABILITIES } from "./capabilities-data";
import { CapabilityStrip } from "./capability-strip";

/** Band 3: Fixed-height, zero-layout-shift architectural stage for capabilities. */
export function CapabilitiesSection() {
  const [activeId, setActiveId] = useState<string>(CAPABILITIES[0].id);
  const reduced = useReducedMotion();
  const activeItem =
    CAPABILITIES.find((item) => item.id === activeId) ?? CAPABILITIES[0];

  return (
    <section
      id="capabilities"
      className="relative w-full scroll-mt-16 overflow-hidden border-b border-border bg-neutral-900 text-neutral-50 dark:bg-surface-solid"
    >
      <div aria-hidden="true" className="landing-specular-line w-full" />
      <div
        aria-hidden="true"
        className="landing-glow pointer-events-none absolute -right-24 -top-24 h-80 w-80"
      />

      <div className="border-b border-white/10">
        <AnimateOnEnter className="flex w-full flex-col gap-4 px-5 py-12 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
            02 / Capabilities
          </span>
          <h2 className="font-serif text-3xl leading-[1.05] tracking-tight text-white sm:text-5xl">
            One ledger. <span className="italic text-primary">Four</span> pillars.
          </h2>
        </AnimateOnEnter>
      </div>

      <div className="grid w-full lg:grid-cols-12">
        <div
          role="tablist"
          aria-label="Platform capabilities"
          className="divide-y divide-white/10 lg:col-span-5 lg:grid lg:grid-rows-4 lg:border-r lg:border-white/10"
        >
          {CAPABILITIES.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(item.id)}
                onMouseEnter={() => setActiveId(item.id)}
                className="group relative flex min-h-24 w-full items-center justify-between gap-4 px-5 py-6 text-left sm:px-10 lg:pl-14 lg:pr-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
              >
                {isActive ? (
                  <>
                    <motion.span
                      layoutId="capability-active-bg"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-0 bg-white/[0.04]"
                    />
                    <motion.span
                      layoutId="capability-active-bar"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-0.5 bg-primary"
                    />
                  </>
                ) : null}

                <span className="relative z-10 flex items-baseline gap-5">
                  <span
                    className={cn(
                      "font-mono text-xs tracking-widest transition-colors",
                      isActive ? "text-primary" : "text-neutral-500",
                    )}
                  >
                    {item.index}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-lg font-medium tracking-tight text-white">
                      {item.title}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-400">
                      {item.metric}
                    </span>
                  </span>
                </span>

                <ArrowRight
                  aria-hidden="true"
                  className={cn(
                    "relative z-10 size-4 shrink-0 transition-transform duration-200",
                    isActive
                      ? "translate-x-0.5 text-primary"
                      : "text-neutral-600 group-hover:text-neutral-300",
                  )}
                />
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          aria-live="polite"
          className="h-[540px] p-6 sm:h-[500px] sm:p-10 lg:col-span-7 lg:h-[520px] lg:p-14 xl:px-20"
        >
          <motion.div
            key={activeItem.id}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="h-full"
          >
            <CapabilityStrip item={activeItem} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
