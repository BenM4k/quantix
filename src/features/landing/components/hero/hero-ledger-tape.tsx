import { CountUpNumber } from "../count-up-number";

/** Rock-solid 3-column hairline proof bar anchored at the base of the hero. */
export function HeroLedgerTape() {
  return (
    <div className="border-y border-border bg-card/30">
      <div className="grid w-full divide-y divide-border sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        <div className="flex flex-col gap-1.5 px-5 py-6 sm:px-10 lg:px-14">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            01 / Automation
          </span>
          <div className="font-sans text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
            <CountUpNumber value={6} suffix=" steps" duration={0.8} />
          </div>
          <span className="text-sm text-muted-foreground">
            Quote to financial statements
          </span>
        </div>

        <div className="flex flex-col gap-1.5 px-5 py-6 sm:px-10 lg:px-14">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            02 / Onboarding
          </span>
          <div className="font-sans text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
            <CountUpNumber prefix="< " value={8} suffix=" min" duration={0.85} />
          </div>
          <span className="text-sm text-muted-foreground">
            Self-serve to first invoice
          </span>
        </div>

        <div className="flex flex-col gap-1.5 px-5 py-6 sm:px-10 lg:px-14">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            03 / Pricing
          </span>
          <div className="font-sans text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-3xl">
            <CountUpNumber prefix="$" value={29} suffix=" / mo" duration={0.9} />
          </div>
          <span className="text-sm text-muted-foreground">
            Flat rate · cancel anytime
          </span>
        </div>
      </div>
    </div>
  );
}
