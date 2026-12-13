"use client";

import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_OUT_EXPO } from "./animate-on-enter";

interface CountUpNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  duration?: number;
}

function formatNumber(num: number, decimals: number): string {
  return decimals > 0
    ? num.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : Math.round(num).toLocaleString("en-US");
}

/** Zero-rerender count-up: renders final value on SSR/first paint and mutates DOM text directly. */
export function CountUpNumber({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
  duration = 0.85,
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !isInView) return;

    const controls = animate(value * 0.75, value, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => {
        el.textContent = `${prefix}${formatNumber(latest, decimals)}${suffix}`;
      },
    });

    return () => controls.stop();
  }, [isInView, value, prefix, suffix, decimals, duration, reduced]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}
      {formatNumber(value, decimals)}
      {suffix}
    </span>
  );
}
