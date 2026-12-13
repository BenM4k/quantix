"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { Customer, OrderStatus, Product, TaxRate } from "@/services/drizzle/schemas";
import type { OrderWithLines } from "@/dal/sales-order/queries";
import { createSalesOrderSchema, type CreateSalesOrderInputSchema } from "@/lib/schemas/sales";
import {
  convertOrderToInvoiceAction,
  updateOrderStatusAction,
  updateSalesOrderAction,
} from "@/app/(app)/[companyId]/sales/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  attachSalesLineTaxes,
  computeSalesTotals,
  SalesLineItemsEditor,
  SalesTotalsSummary,
} from "@/components/sales/sales-line-items-editor";
import { EditOrderHeader } from "./order-edit-header";

interface EditOrderClientProps {
  companyId: string;
  order: OrderWithLines;
  customers: Customer[];
  products: Product[];
  taxRates: TaxRate[];
  userRole: string;
}

export function EditOrderClient({
  companyId,
  order,
  customers,
  products,
  taxRates,
}: EditOrderClientProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const isEditable = order.status === "draft" || order.status === "confirmed";

  const form = useForm<CreateSalesOrderInputSchema>({
    resolver: zodResolver(createSalesOrderSchema),
    defaultValues: {
      customerId: order.customerId,
      orderDate: order.orderDate,
      notes: order.notes || "",
      lines: order.lines.map((l) => ({
        productId: l.productId,
        description: l.description,
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice),
        taxRateId: l.taxRateId || null,
        taxAmount: Number(l.taxAmount),
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const watchedLines = form.watch("lines");
  const { subtotal, taxTotal, total } = computeSalesTotals(watchedLines, taxRates);

  const handleStatusChange = (newStatus: OrderStatus) => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(companyId, order.id, newStatus);
      if (res.ok) router.refresh();
      else setErrorMessage(res.error || "An error occurred");
    });
  };

  const handleConvert = () => {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await convertOrderToInvoiceAction(companyId, order.id);
      if (res.ok && res.data) router.push(`/${companyId}/sales/invoices?selected=${res.data.id}`);
      else setErrorMessage(res.error || "An error occurred");
    });
  };

  const onSubmit = (data: CreateSalesOrderInputSchema) => {
    setErrorMessage(null);
    startTransition(async () => {
      const linesWithTax = attachSalesLineTaxes(data.lines, taxRates);
      const res = await updateSalesOrderAction(companyId, order.id, { ...data, lines: linesWithTax });
      if (res.ok) router.refresh();
      else setErrorMessage(res.error || "An error occurred");
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <EditOrderHeader
        companyId={companyId}
        orderNumber={order.orderNumber}
        customerName={order.customerName}
        status={order.status}
        isPending={isPending}
        onStatusChange={handleStatusChange}
        onConvert={handleConvert}
      />

      {!isEditable && (
        <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/60 p-4 text-sm text-muted-foreground">
          <span>This sales order is in <strong>{order.status.toUpperCase()}</strong> status and is read-only.</span>
          <Badge variant="outline">{order.status}</Badge>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm font-medium text-destructive">
          {errorMessage}
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <fieldset disabled={!isEditable} className="group-disabled:opacity-75 space-y-6">
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border/80 bg-card p-6 md:grid-cols-2">
            <Field>
              <FieldLabel>Customer</FieldLabel>
              <select aria-label="Customer" {...form.register("customerId")} className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm">
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field>
              <FieldLabel>Order Date</FieldLabel>
              <Input type="date" {...form.register("orderDate")} />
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
            isEditable={isEditable}
          />
        </fieldset>

        <SalesTotalsSummary subtotal={subtotal} taxTotal={taxTotal} total={total} />

        {isEditable && (
          <div className="flex justify-end gap-4">
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              Update Order
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
