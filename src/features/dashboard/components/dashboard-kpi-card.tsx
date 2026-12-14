"use client";

import type * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

function MiniBarChart({ color = "var(--color-primary)" }: { color?: string }) {
  const bars = [40, 65, 50, 80, 60, 95, 72];
  const max = Math.max(...bars);
  return (
    <svg viewBox="0 0 80 36" className="h-9 w-full" preserveAspectRatio="none">
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 12 + 1}
          y={36 - (h / max) * 32}
          width={9}
          height={(h / max) * 32}
          rx={3}
          fill={color}
          opacity={i === bars.length - 1 ? 1 : 0.45}
        />
      ))}
    </svg>
  );
}

function MiniLineChart({ color = "var(--color-primary)" }: { color?: string }) {
  const pts = [28, 22, 26, 18, 24, 14, 12, 16, 8];
  const w = 100;
  const h = 36;
  const xStep = w / (pts.length - 1);
  const points = pts.map((y, i) => `${i * xStep},${y}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline points={`${points} ${(pts.length - 1) * xStep},${h} 0,${h}`} fill="url(#lg)" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((y, i) => (
        <circle key={i} cx={i * xStep} cy={y} r="2.5" fill={color} />
      ))}
    </svg>
  );
}

export type CardVariant = "image" | "bar" | "line" | "actions";

interface KpiCardProps {
  label: string;
  value: string;
  trend?: number;
  icon: React.ElementType;
  variant: CardVariant;
  actionHref?: string;
  actionLabel?: string;
}

export function KpiCard({
  label,
  value,
  trend,
  icon: Icon,
  variant,
  actionHref,
  actionLabel = "View all",
}: KpiCardProps) {
  const isPos = trend == null || trend >= 0;

  return (
    <div className="relative flex flex-col gap-0 overflow-hidden rounded-2xl border border-border bg-card transition-shadow duration-200 hover:shadow-lg">
      <div className="flex flex-col gap-2 px-5 pt-5 pb-3">
        <div className="flex items-start justify-between">
          <span className="text-xs font-semibold text-muted-foreground">{label}</span>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          </div>
        </div>
        <p className="text-[1.6rem] leading-none font-extrabold tracking-tight text-foreground">
          {value}
        </p>
        {trend != null && (
          <div
            className={cn(
              "flex items-center gap-1 text-[11px] font-semibold",
              isPos ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500",
            )}
          >
            {isPos ? (
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{Math.abs(trend).toFixed(1)}% from last month</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-end px-4 pb-4">
        {variant === "bar" && (
          <div className="mt-1">
            <MiniBarChart color="var(--color-primary)" />
          </div>
        )}
        {variant === "line" && (
          <div className="mt-1">
            <MiniLineChart color="var(--color-primary)" />
          </div>
        )}
        {variant === "image" && (
          <div className="relative mt-1 flex h-20 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/5 to-primary/15">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,var(--color-primary),transparent_60%)] opacity-20" />
            <Clock className="h-10 w-10 text-primary/30" aria-hidden="true" />
          </div>
        )}
        {variant === "actions" && actionHref && (
          <Link
            href={actionHref}
            className="mt-2 flex items-center justify-between rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span>{actionLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
