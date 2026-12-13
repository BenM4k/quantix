"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, FileText, Loader2 } from "lucide-react";
import type { Customer, Product, TaxRate } from "@/services/drizzle/schemas";
import {
  createQuoteSchema,
  type CreateQuoteInputSchema,
} from "@/lib/schemas/sales";
import { createQuoteAction } from "@/app/(app)/[companyId]/sales/quotes/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  attachSalesLineTaxes,
  computeSalesTotals,
  SalesLineItemsEditor,
  SalesTotalsSummary,
} from "@/components/sales/sales-line-items-editor";

interface NewQuoteClientProps {
  companyId: string;
  customers: Customer[];
  products: Product[];
  taxRates: TaxRate[];
}

export function NewQuoteClient({
  companyId,
  customers,
  products,
  taxRates,
}: NewQuoteClientProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<CreateQuoteInputSchema>({
    resolver: zodResolver(createQuoteSchema),
    defaultValues: {
      customerId: customers[0]?.id || "",
      quoteDate: new Date().toISOString().split("T")[0],
      expiryDate: "",
      notes: "",
      lines: [{ productId: "", description: "", quantity: 1, unitPrice: 0, taxRateId: null, taxAmount: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const watchedLines = form.watch("lines");
  const { subtotal, taxTotal, total } = computeSalesTotals(watchedLines, taxRates);

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    form.setValue(`lines.${index}.productId`, productId);
    form.setValue(`lines.${index}.description`, prod.name);
    form.setValue(`lines.${index}.unitPrice`, Number(prod.sellPrice));
    form.setValue(`lines.${index}.taxRateId`, prod.taxRateId || null);
  };

  const onSubmit = (data: CreateQuoteInputSchema) => {
    setErrorMessage(null);
    startTransition(async () => {
      const linesWithTax = attachSalesLineTaxes(data.lines, taxRates);
      const res = await createQuoteAction(companyId, { ...data, lines: linesWithTax });
      if (res.ok && res.data) router.push(`/${companyId}/sales/quotes/${res.data.id}`);
      else setErrorMessage(res.error || "An error occurred");
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/${companyId}/sales/quotes`}>
          <Button variant="outline" size="icon" aria-label="Back to quotes">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
            <span>Create Sales Quote</span>
          </h2>
          <p className="text-xs text-muted-foreground">Draft a new sales quote for a customer.</p>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm font-medium text-destructive">
          {errorMessage}
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="glass-surface-elevated grid grid-cols-1 gap-6 rounded-3xl border border-border/80 p-8 shadow-2xl md:grid-cols-3 md:p-10">
          <Field>
            <FieldLabel>Customer *</FieldLabel>
            <select aria-label="Customer" {...form.register("customerId")} className="h-11 w-full rounded-xl border border-border/80 bg-[var(--surface-solid-raised)] px-4 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none">
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field>
            <FieldLabel>Quote Date *</FieldLabel>
            <Input type="date" {...form.register("quoteDate")} />
          </Field>
          <Field>
            <FieldLabel>Expiration Date</FieldLabel>
            <Input type="date" {...form.register("expiryDate")} />
          </Field>
        </div>

        <SalesLineItemsEditor
          form={form}
          fields={fields}
          watchedLines={watchedLines}
          products={products}
          taxRates={taxRates}
          onAddLine={() => append({ productId: "", description: "", quantity: 1, unitPrice: 0, taxRateId: null, taxAmount: 0 })}
          onRemoveLine={(i) => remove(i)}
          onProductSelect={handleProductSelect}
          elevated
        />

        <SalesTotalsSummary subtotal={subtotal} taxTotal={taxTotal} total={total} />

        <div className="flex justify-end gap-4">
          <Link href={`/${companyId}/sales/quotes`}>
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Save Quote
          </Button>
        </div>
      </form>
    </div>
  );
}
