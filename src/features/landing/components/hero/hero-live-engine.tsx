"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE_OUT_EXPO } from "../animate-on-enter";

const BASE_CURVE = "M0,48 Q38,44 76,34 T156,26 T234,15 T300,8";
const BASE_AREA = `${BASE_CURVE} L300,60 L0,60 Z`;

const BASE_ROWS = [
  { id: "INV-1042", account: "Payment · Acme Retail", delta: "+$1,240.00", positive: true },
  { id: "JE-2207", account: "DR Cash · CR Receivables", delta: "$1,240.00", positive: false },
  { id: "STK-409", account: "DR COGS · CR Inventory", delta: "$642.00", positive: false },
];

/** Interactive double-entry ledger console mounted directly in the hero right column. */
export function HeroLiveEngine() {
  const [simulated, setSimulated] = useState(false);
  const reduced = useReducedMotion();

  const netProfit = simulated ? "$7,128.00" : "$6,530.00";
  const revenue = simulated ? "$25,520.00" : "$24,280.00";
  const margin = simulated ? "40.2%" : "39.7%";

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.2, ease: EASE_OUT_EXPO }}
      className="landing-stage-bg relative border border-border"
    >
      <div aria-hidden="true" className="landing-specular-line w-full" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          <span className="landing-pulse-dot size-1.5 rounded-full bg-primary" />
          Live double-entry ledger
        </span>
        <button
          type="button"
          onClick={() => setSimulated((s) => !s)}
          className="inline-flex h-8 items-center gap-1.5 border border-border bg-background/70 px-3 font-mono text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {simulated ? (
            <>
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset
            </>
          ) : (
            <>
              <Plus className="size-3 text-primary" aria-hidden="true" />
              Simulate +$1,240 sale
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
        <div className="px-4 py-4 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Net profit
          </div>
          <div className="mt-1.5 font-sans text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
            {netProfit}
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-success tabular-nums">
            {simulated ? "+14.8%" : "+12.4%"}
          </div>
        </div>

        <div className="px-4 py-4 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Revenue
          </div>
          <div className="mt-1.5 font-sans text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
            {revenue}
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-success tabular-nums">
            {simulated ? "+14.7%" : "+9.1%"}
          </div>
        </div>

        <div className="px-4 py-4 sm:px-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Gross margin
          </div>
          <div className="mt-1.5 font-sans text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
            {margin}
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
            {simulated ? "$10,248.00" : "$9,650.00"}
          </div>
        </div>
      </div>

      <div className="border-b border-border px-5 py-4">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          <span>Cash flow · August</span>
          <span className="text-success tabular-nums">
            {simulated ? "+$8,590" : "+$7,350"}
          </span>
        </div>
        <svg
          viewBox="0 0 300 60"
          className="h-14 w-full overflow-visible"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="hero-cash-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={BASE_AREA} fill="url(#hero-cash-area)" />
          <motion.path
            d={BASE_CURVE}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, delay: 0.25, ease: EASE_OUT_EXPO }}
          />
        </svg>
      </div>

      <ul className="divide-y divide-border font-mono text-xs">
        {simulated ? (
          <motion.li
            initial={reduced ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="flex items-center justify-between gap-3 bg-accent/50 px-5 py-2.5"
          >
            <span className="flex items-center gap-3 truncate">
              <span className="font-semibold text-primary">JE-2208</span>
              <span className="truncate text-foreground">
                DR Cash · CR Revenue &amp; COGS
              </span>
            </span>
            <span className="shrink-0 font-semibold text-success tabular-nums">
              +$1,240.00
            </span>
          </motion.li>
        ) : null}
        {BASE_ROWS.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-3 px-5 py-2.5"
          >
            <span className="flex items-center gap-3 truncate">
              <span className="text-muted-foreground">{row.id}</span>
              <span className="truncate text-foreground">{row.account}</span>
            </span>
            <span
              className={cn(
                "shrink-0 tabular-nums",
                row.positive ? "text-success" : "text-muted-foreground",
              )}
            >
              {row.delta}
            </span>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
