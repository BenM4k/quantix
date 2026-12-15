import { Skeleton } from "@/components/ui/skeleton";

export function OnboardingFormSkeleton() {
  return (
    <div
      data-testid="onboarding-form-skeleton"
      className="w-full max-w-2xl rounded-2xl glass-surface-elevated p-6 sm:p-8 space-y-6 animate-pulse"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
          <Skeleton className="h-9 rounded-xl" />
        </div>
        <div className="space-y-2 pt-2 text-center">
          <Skeleton className="mx-auto h-8 w-64 rounded-lg" />
          <Skeleton className="mx-auto h-4 w-80 max-w-full rounded-md" />
        </div>
      </div>

      <div className="space-y-5 pt-2">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-28 rounded-md" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border/50 pt-5">
        <Skeleton className="h-11 w-24 rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
    </div>
  );
}
