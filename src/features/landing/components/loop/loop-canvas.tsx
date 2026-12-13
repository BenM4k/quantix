"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_OUT_EXPO } from "../animate-on-enter";
import type { LoopCanvasData, LoopTone } from "./loop-data";

const toneText: Record<LoopTone, string> = {
  default: "text-foreground",
  success: "text-success",
  muted: "text-muted-foreground",
  primary: "text-primary",
};

const toneStatus: Record<LoopTone, string> = {
  default: "text-foreground",
  success: "text-success",
  muted: "text-muted-foreground",
  primary: "text-primary",
};

/** Snappy GPU-animated ledger canvas for the active stage of the core loop. */
export function LoopCanvas({ canvas }: { canvas: LoopCanvasData }) {
  const reduced = useReducedMotion();
  const cols = canvas.columns;

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className="flex h-full flex-col justify-between p-6 sm:p-10 lg:p-14 xl:px-20 xl:py-16"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-6">
          <div>
            <h3 className="font-serif text-2xl tracking-tight text-foreground sm:text-3xl">
              {canvas.heading}
            </h3>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {canvas.meta}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em]",
              toneStatus[canvas.status.tone],
            )}
          >
            <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {canvas.status.label}
          </span>
        </div>

        {cols ? (
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-6 border-b border-border py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <span>{cols[0]}</span>
            <span className="w-20 text-right">{cols[1]}</span>
            <span className="w-24 text-right">{cols[2]}</span>
          </div>
        ) : null}

        <ul className="divide-y divide-border">
          {canvas.rows.map((row) => (
            <li
              key={row.label}
              className={cn(
                "grid items-baseline gap-x-6 py-4 text-sm sm:text-[15px]",
                cols ? "grid-cols-[1fr_auto_auto]" : "grid-cols-[1fr_auto]",
              )}
            >
              <span className="text-foreground">{row.label}</span>
              <span
                className={cn(
                  "text-right font-mono text-sm font-medium tabular-nums",
                  cols && "w-20",
                  toneText[row.tone ?? "default"],
                )}
              >
                {row.value}
              </span>
              {cols ? (
                <span className="w-24 text-right font-mono text-sm font-medium tabular-nums text-foreground">
                  {row.extra}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex items-baseline justify-between border-t border-foreground/30 pt-5">
        <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {canvas.footer.label}
        </span>
        <span className="font-sans text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
          {canvas.footer.value}
        </span>
      </div>
    </motion.div>
  );
}
