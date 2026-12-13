ALTER TABLE "journal_entry" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
ALTER TABLE "stock_adjustment" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
ALTER TABLE "invoice" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "idempotency_key" text;--> statement-breakpoint
ALTER TABLE "audit_log" ALTER COLUMN "user_id" SET DATA TYPE text USING "user_id"::text;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_org_idempotency_unique" UNIQUE("organization_id","idempotency_key");--> statement-breakpoint
ALTER TABLE "stock_adjustment" ADD CONSTRAINT "stock_adjustment_org_idempotency_unique" UNIQUE("organization_id","idempotency_key");--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_org_idempotency_unique" UNIQUE("organization_id","idempotency_key");--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_org_idempotency_unique" UNIQUE("organization_id","idempotency_key");