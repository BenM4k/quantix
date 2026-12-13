"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { AnimateOnEnter } from "../animate-on-enter";
import { LoopCanvas } from "./loop-canvas";
import { LOOP_STEPS } from "./loop-data";

const STEP_MS = 4200;

/** Band 2: Full-bleed architectural split walking through the 6-step sales-to-ledger loop. */
export function LoopSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20%" });
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && !reduced;

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(
      () => setActive((i) => (i + 1) % LOOP_STEPS.length),
      STEP_MS,
    );
    return () => window.clearTimeout(id);
  }, [active, running]);

  const current = LOOP_STEPS[active];

  return (
    <section id="loop" className="scroll-mt-16 border-b border-border">
      <div className="border-b border-border">
        <AnimateOnEnter className="flex w-full flex-col gap-4 px-5 py-12 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
            01 / The core loop
          </span>
          <h2 className="font-serif text-3xl leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            Six steps. <span className="italic text-primary">Zero</span> manual posting.
          </h2>
        </AnimateOnEnter>
      </div>

      <div
        ref={ref}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="grid w-full lg:grid-cols-12"
      >
        <ol
          aria-label="Sales loop steps"
          className="divide-y divide-border lg:col-span-5 lg:border-r lg:border-border"
        >
          {LOOP_STEPS.map((step, i) => {
            const isActive = i === active;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "group relative flex min-h-20 w-full items-start gap-5 px-5 py-5 text-left transition-colors duration-200 sm:px-10 lg:pl-14 lg:pr-8",
                    isActive ? "bg-card/60" : "hover:bg-card/30",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="loop-active-rule"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-0.5 bg-primary"
                    />
                  ) : null}
                  <span
                    className={cn(
                      "pt-1 font-mono text-xs tracking-widest transition-colors",
                      isActive ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {step.index}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                      {step.title}
                    </span>
                    <span className="text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </span>
                  </span>
                  {isActive ? (
                    <motion.span
                      key={`${step.id}-${running}`}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px origin-left bg-primary"
                      initial={{ scaleX: running ? 0 : 1 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: running ? STEP_MS / 1000 : 0,
                        ease: "linear",
                      }}
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="landing-stage-bg relative lg:col-span-7">
          <div aria-live="polite" className="h-full">
            <LoopCanvas key={current.id} canvas={current.canvas} />
          </div>
        </div>
      </div>
    </section>
  );
}
