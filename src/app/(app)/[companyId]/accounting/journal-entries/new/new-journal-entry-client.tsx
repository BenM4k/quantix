"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import type { LedgerAccount } from "@/services/drizzle/schemas";
import {
  createJournalEntrySchema,
  type CreateJournalEntryInput,
} from "@/lib/schemas/accounting";
import { createJournalEntryAction } from "@/app/(app)/[companyId]/accounting/journal-entries/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { JournalEntryLinesEditor } from "@/app/(app)/[companyId]/accounting/journal-entries/new/journal-entry-lines-editor";

interface NewJournalEntryClientProps {
  companyId: string;
  accounts: LedgerAccount[];
}

export function NewJournalEntryClient({
  companyId,
  accounts,
}: NewJournalEntryClientProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const todayStr = new Date().toISOString().split("T")[0];

  const form = useForm<CreateJournalEntryInput>({
    resolver: zodResolver(createJournalEntrySchema),
    defaultValues: {
      entryDate: todayStr,
      description: "",
      sourceType: "manual",
      lines: [
        { accountId: "", debit: 0, credit: 0, description: "" },
        { accountId: "", debit: 0, credit: 0, description: "" },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lines",
  });

  const watchedLines = form.watch("lines");
  const totalDebit = watchedLines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
  const totalCredit = watchedLines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
  const diff = Math.abs(totalDebit - totalCredit);
  const isBalanced = diff < 0.0001 && totalDebit > 0;

  const onSubmit = (data: CreateJournalEntryInput) => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await createJournalEntryAction(companyId, data);
      if (res.ok) {
        router.push(`/${companyId}/accounting/journal-entries?selected=${res.value.id}`);
      } else {
        setErrorMessage(res.error.message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex items-center gap-4 border-b border-border/40 pb-4">
        <Link href={`/${companyId}/accounting/journal-entries`}>
          <Button variant="outline" size="sm" className="h-9 w-9 rounded-full p-0" aria-label="Back to journal entries">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
            <span>Create Manual Transaction</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Enter debit and credit line items. Total debits must equal total credits to post.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm font-medium text-destructive">
          {errorMessage}
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="glass-surface-elevated grid grid-cols-1 gap-6 rounded-3xl border border-border/80 p-8 shadow-2xl md:grid-cols-2 md:p-10">
          <Field>
            <FieldLabel htmlFor="entryDate">Entry Date *</FieldLabel>
            <Input id="entryDate" type="date" {...form.register("entryDate")} />
            {form.formState.errors.entryDate && (
              <FieldError>{form.formState.errors.entryDate.message}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="description">Description / Header Memo *</FieldLabel>
            <Input
              id="description"
              {...form.register("description")}
              placeholder="e.g. Monthly rent adjustment"
            />
            {form.formState.errors.description && (
              <FieldError>{form.formState.errors.description.message}</FieldError>
            )}
          </Field>
        </div>

        <JournalEntryLinesEditor
          fields={fields}
          accounts={accounts}
          register={form.register}
          errors={form.formState.errors}
          append={append}
          remove={remove}
          totalDebit={totalDebit}
          totalCredit={totalCredit}
          diff={diff}
          isBalanced={isBalanced}
        />

        <div className="flex justify-end gap-3">
          <Link href={`/${companyId}/accounting/journal-entries`}>
            <Button variant="outline" type="button">Cancel</Button>
          </Link>
          <Button type="submit" disabled={!isBalanced || isPending} className="flex items-center gap-2 px-6">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Post Transaction</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
