import React from "react";
import { TrendingUp, ChevronDown, User } from "lucide-react";
import { CountUpNumber } from "./count-up-number";
import { HeroCashFlowChart } from "./hero-cash-flow-chart";
import {
  HeroMockupSidebar,
  HeroPeriodStatusCard,
  SupportingStat,
} from "./hero-mockup-parts";

export function HeroDashboardMockup() {
  return (
    <div className="w-full bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl shadow-stone-300/40 dark:shadow-black/50 p-3 sm:p-5 text-xs text-stone-700 dark:text-stone-300 select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-stone-900 dark:text-stone-100 text-sm">
            Overview
          </span>
        </div>
        <button
          type="button"
          className="flex items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-800 px-2.5 py-1 rounded-md border border-stone-200/80 dark:border-stone-700"
        >
          <span>August 2025</span>
          <ChevronDown className="w-3 h-3 text-stone-400" />
        </button>
      </div>

      {/* Body: Sidebar + Main */}
      <div className="flex gap-4 pt-3.5">
        <HeroMockupSidebar />

        {/* Dashboard Content */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* Hero Stat Row: 1 dominant + 3 supporting */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-1 p-3.5 rounded-xl border border-primary/20 bg-primary/5 dark:bg-primary/8 flex flex-col justify-between">
              <div className="text-[10px] font-medium text-stone-500 dark:text-stone-400">
                Net profit
              </div>
              <div className="mt-2">
                <div className="font-serif text-2xl sm:text-3xl font-normal text-stone-900 dark:text-stone-100 leading-none tracking-tight">
                  <CountUpNumber prefix="$" value={6530} />
                </div>
                <div className="flex items-center gap-1 mt-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <TrendingUp className="w-3 h-3" />
                  <span>+11.4% vs last month</span>
                </div>
              </div>
            </div>

            <div className="col-span-2 grid grid-rows-2 gap-2">
              <SupportingStat
                label="Revenue"
                value={<CountUpNumber prefix="$" value={24280} />}
                growth="+12.5%"
              />
              <div className="grid grid-cols-2 gap-2">
                <SupportingStat
                  label="Gross profit"
                  value={<CountUpNumber prefix="$" value={9650} />}
                  growth="+8.2%"
                />
                <SupportingStat
                  label="Receivables"
                  value={<CountUpNumber prefix="$" value={18620} />}
                  growth="+4.3%"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <HeroCashFlowChart />
            <HeroPeriodStatusCard />
          </div>
        </div>
      </div>
    </div>
  );
}
