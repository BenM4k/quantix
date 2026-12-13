"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_OUT_EXPO } from "../animate-on-enter";
import {
  ENTITY_SNAPSHOT,
  ONBOARDING_STEPS,
  PNL_SNAPSHOT,
  STOCK_SNAPSHOT,
  type CapabilityItem,
  type CapabilityKind,
} from "./capabilities-data";

function CapabilityVisual({ kind }: { kind: CapabilityKind }) {
  const reduced = useReducedMotion();

  if (kind === "pnl") {
    return (
      <div className="border-t border-white/10">
        <ul className="divide-y divide-white/10">
          {PNL_SNAPSHOT.map((row) => (
            <li key={row.label} className="flex items-baseline justify-between py-3.5">
              <span className="text-sm text-neutral-300">{row.label}</span>
              <span
                className={cn(
                  "font-sans text-lg font-semibold tabular-nums",
                  row.accent ? "text-primary" : "text-white",
                )}
              >
                {row.value}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-white/20 pt-3.5 font-mono text-xs text-neutral-400">
          <span>Trial balance</span>
          <span className="text-success">Debits = Credits · 100%</span>
        </div>
      </div>
    );
  }

  if (kind === "stock") {
    return (
      <ul className="divide-y divide-white/10 border-t border-white/10">
        {STOCK_SNAPSHOT.map((item, i) => (
          <li key={item.name} className="space-y-2 py-3.5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm font-medium text-white">{item.name}</span>
              <span className="flex items-baseline gap-4 font-mono text-xs tabular-nums">
                <span className="text-neutral-400">{item.qty} units</span>
                <span className="font-sans text-sm font-semibold text-white">
                  {item.value}
                </span>
              </span>
            </div>
            <div className="h-1 overflow-hidden bg-white/10">
              <motion.div
                className="h-full origin-left bg-primary"
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: item.pct / 100 }}
                transition={{
                  delay: i * 0.05,
                  duration: 0.45,
                  ease: EASE_OUT_EXPO,
                }}
                style={reduced ? { transform: `scaleX(${item.pct / 100})` } : undefined}
              />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (kind === "entities") {
    return (
      <ul className="divide-y divide-white/10 border-t border-white/10">
        {ENTITY_SNAPSHOT.map((entity) => (
          <li key={entity.name} className="flex items-center justify-between py-4">
            <div>
              <div className="text-base font-medium text-white">{entity.name}</div>
              <div className="mt-0.5 font-mono text-xs text-neutral-400">
                {entity.role}
              </div>
            </div>
            <span
              className={cn(
                "font-mono text-xs uppercase tracking-wider",
                entity.active ? "text-primary" : "text-neutral-500",
              )}
            >
              {entity.active ? "Active" : "Switch"}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-5 border-t border-white/10 pt-5">
      <div className="h-1 overflow-hidden bg-white/10">
        <motion.div
          className="h-full origin-left bg-primary"
          initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
        />
      </div>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {ONBOARDING_STEPS.map((step) => (
          <div key={step.step} className="space-y-1">
            <div className="font-mono text-xs text-primary">{step.step}</div>
            <div className="text-sm font-medium text-white">{step.title}</div>
            <div className="font-mono text-xs text-neutral-400 tabular-nums">
              {step.time}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Fixed-height right-hand visual stage for the selected capability pillar. */
export function CapabilityStrip({ item }: { item: CapabilityItem }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <div className="flex items-center justify-between gap-4 font-mono text-xs uppercase tracking-[0.16em] text-neutral-400">
          <span className="text-primary">{item.index} / Capability</span>
          <span>{item.metric}</span>
        </div>
        <h3 className="mt-4 font-serif text-3xl tracking-tight text-white sm:text-4xl">
          {item.title}
        </h3>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
          {item.summary}
        </p>
      </div>
      <CapabilityVisual kind={item.kind} />
    </div>
  );
}
