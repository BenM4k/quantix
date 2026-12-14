"use client";

import type {
  FieldArrayWithId,
  FieldErrors,
  UseFieldArrayAppend,
  UseFieldArrayRemove,
  UseFormRegister,
} from "react-hook-form";
import { CheckCircle2, Plus, Trash2, XCircle } from "lucide-react";
import type { LedgerAccount } from "@/services/drizzle/schemas";
import type { CreateJournalEntryInput } from "@/lib/schemas/accounting";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface JournalEntryLinesEditorProps {
  fields: FieldArrayWithId<CreateJournalEntryInput, "lines", "id">[];
  accounts: LedgerAccount[];
  register: UseFormRegister<CreateJournalEntryInput>;
  errors: FieldErrors<CreateJournalEntryInput>;
  append: UseFieldArrayAppend<CreateJournalEntryInput, "lines">;
  remove: UseFieldArrayRemove;
  totalDebit: number;
  totalCredit: number;
  diff: number;
  isBalanced: boolean;
}

export function JournalEntryLinesEditor({
  fields,
  accounts,
  register,
  errors,
  append,
  remove,
  totalDebit,
  totalCredit,
  diff,
  isBalanced,
}: JournalEntryLinesEditorProps) {
  return (
    <div className="glass-surface-elevated space-y-6 rounded-3xl border border-border/80 p-8 shadow-2xl md:p-10">
      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
          Journal Lines ({fields.length})
        </h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ accountId: "", debit: 0, credit: 0, description: "" })}
          className="flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Line</span>
        </Button>
      </div>

      <div className="space-y-4">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="grid grid-cols-12 items-start gap-4 rounded-2xl border border-border/60 bg-[var(--surface-solid)] p-4 md:p-6"
          >
            <div className="col-span-12 md:col-span-4">
              <Field>
                <FieldLabel className="text-xs font-medium text-muted-foreground">
                  Account #{index + 1} *
                </FieldLabel>
                <select
                  aria-label={`Account for line ${index + 1}`}
                  {...register(`lines.${index}.accountId`)}
                  className="h-11 w-full rounded-xl border border-border/80 bg-[var(--surface-solid-raised)] px-4 py-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
                >
                  <option value="">Select account...</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} — {acc.name} ({acc.type})
                    </option>
                  ))}
                </select>
                {errors.lines?.[index]?.accountId && (
                  <FieldError>{errors.lines[index]?.accountId?.message}</FieldError>
                )}
              </Field>
            </div>

            <div className="col-span-12 md:col-span-3">
              <Field>
                <FieldLabel className="text-[11px] text-muted-foreground">
                  Line Description
                </FieldLabel>
                <Input
                  className="h-9 text-xs"
                  {...register(`lines.${index}.description`)}
                  placeholder="Optional memo"
                />
              </Field>
            </div>

            <div className="col-span-6 md:col-span-2">
              <Field>
                <FieldLabel className="text-[11px] text-muted-foreground">
                  Debit ($)
                </FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className="h-9 font-mono text-xs"
                  {...register(`lines.${index}.debit`, { valueAsNumber: true })}
                />
              </Field>
            </div>

            <div className="col-span-5 md:col-span-2">
              <Field>
                <FieldLabel className="text-[11px] text-muted-foreground">
                  Credit ($)
                </FieldLabel>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className="h-9 font-mono text-xs"
                  {...register(`lines.${index}.credit`, { valueAsNumber: true })}
                />
              </Field>
            </div>

            <div className="col-span-1 flex items-center justify-center pt-5">
              <button
                type="button"
                aria-label={`Remove line ${index + 1}`}
                disabled={fields.length <= 2}
                onClick={() => remove(index)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {errors.lines?.root && (
        <FieldError>{errors.lines.root.message}</FieldError>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/60 p-4 font-mono text-xs">
        <div className="flex items-center gap-6">
          <div>
            <span className="uppercase text-muted-foreground">Total Debit: </span>
            <span className="font-bold text-foreground">${totalDebit.toFixed(2)}</span>
          </div>
          <div>
            <span className="uppercase text-muted-foreground">Total Credit: </span>
            <span className="font-bold text-foreground">${totalCredit.toFixed(2)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isBalanced ? (
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 font-sans font-semibold text-emerald-500">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Entry Balanced</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1 font-sans font-semibold text-rose-500">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Out of balance by ${diff.toFixed(2)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
