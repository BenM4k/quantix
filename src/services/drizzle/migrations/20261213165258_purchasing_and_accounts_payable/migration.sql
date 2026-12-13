CREATE TYPE "purchase_order_status" AS ENUM('draft', 'sent', 'partially_received', 'received', 'cancelled');--> statement-breakpoint
CREATE TYPE "vendor_bill_status" AS ENUM('unpaid', 'partial', 'paid', 'void');--> statement-breakpoint
ALTER TYPE "journal_source_type" ADD VALUE 'goods_receipt';--> statement-breakpoint
ALTER TYPE "journal_source_type" ADD VALUE 'vendor_bill';--> statement-breakpoint
ALTER TYPE "journal_source_type" ADD VALUE 'vendor_payment';--> statement-breakpoint
ALTER TYPE "stock_movement_type" ADD VALUE 'purchase';--> statement-breakpoint
ALTER TYPE "stock_movement_type" ADD VALUE 'purchase_reversal';--> statement-breakpoint
CREATE TABLE "goods_receipt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"receipt_number" text NOT NULL,
	"receipt_date" date NOT NULL,
	"journal_entry_id" uuid,
	"notes" text,
	"idempotency_key" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goods_receipt_org_number_unique" UNIQUE("organization_id","receipt_number"),
	CONSTRAINT "goods_receipt_org_id_unique" UNIQUE("organization_id","id"),
	CONSTRAINT "goods_receipt_org_idempotency_unique" UNIQUE("organization_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "goods_receipt_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"goods_receipt_id" uuid NOT NULL,
	"purchase_order_line_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity_received" numeric(19,4) NOT NULL,
	"unit_cost" numeric(19,4) NOT NULL,
	"line_total" numeric(19,4) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goods_receipt_line_org_id_unique" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "purchase_order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"vendor_id" uuid NOT NULL,
	"po_number" text NOT NULL,
	"order_date" date NOT NULL,
	"expected_date" date,
	"status" "purchase_order_status" DEFAULT 'draft'::"purchase_order_status" NOT NULL,
	"subtotal" numeric(19,4) DEFAULT '0' NOT NULL,
	"tax_total" numeric(19,4) DEFAULT '0' NOT NULL,
	"total" numeric(19,4) DEFAULT '0' NOT NULL,
	"notes" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "purchase_order_org_number_unique" UNIQUE("organization_id","po_number"),
	CONSTRAINT "purchase_order_org_id_unique" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "purchase_order_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"description" text NOT NULL,
	"quantity_ordered" numeric(19,4) NOT NULL,
	"quantity_received" numeric(19,4) DEFAULT '0' NOT NULL,
	"quantity_billed" numeric(19,4) DEFAULT '0' NOT NULL,
	"unit_cost" numeric(19,4) NOT NULL,
	"tax_rate_id" uuid,
	"tax_amount" numeric(19,4) DEFAULT '0' NOT NULL,
	"line_total" numeric(19,4) NOT NULL,
	"line_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "purchase_order_line_org_id_unique" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "vendor" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"tax_id" text,
	"payment_terms_days" integer DEFAULT 30 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendor_org_id_unique" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "vendor_bill" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"vendor_id" uuid NOT NULL,
	"fiscal_period_id" uuid NOT NULL,
	"bill_number" text NOT NULL,
	"vendor_invoice_ref" text,
	"status" "vendor_bill_status" DEFAULT 'unpaid'::"vendor_bill_status" NOT NULL,
	"bill_date" date NOT NULL,
	"due_date" date NOT NULL,
	"subtotal" numeric(19,4) DEFAULT '0' NOT NULL,
	"tax_total" numeric(19,4) DEFAULT '0' NOT NULL,
	"total" numeric(19,4) DEFAULT '0' NOT NULL,
	"journal_entry_id" uuid,
	"source_purchase_order_id" uuid,
	"notes" text,
	"idempotency_key" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendor_bill_org_number_unique" UNIQUE("organization_id","bill_number"),
	CONSTRAINT "vendor_bill_org_id_unique" UNIQUE("organization_id","id"),
	CONSTRAINT "vendor_bill_org_idempotency_unique" UNIQUE("organization_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "vendor_bill_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"vendor_bill_id" uuid NOT NULL,
	"purchase_order_line_id" uuid,
	"product_id" uuid,
	"expense_account_id" uuid,
	"description" text NOT NULL,
	"quantity" numeric(19,4) NOT NULL,
	"unit_price" numeric(19,4) NOT NULL,
	"tax_rate_id" uuid,
	"tax_amount" numeric(19,4) DEFAULT '0' NOT NULL,
	"line_total" numeric(19,4) NOT NULL,
	"line_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendor_bill_line_org_id_unique" UNIQUE("organization_id","id")
);
--> statement-breakpoint
CREATE TABLE "vendor_payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organization_id" text NOT NULL,
	"vendor_bill_id" uuid NOT NULL,
	"amount" numeric(19,4) NOT NULL,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	"method" "payment_method" NOT NULL,
	"reference" text,
	"journal_entry_id" uuid,
	"idempotency_key" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendor_payment_org_id_unique" UNIQUE("organization_id","id"),
	CONSTRAINT "vendor_payment_org_idempotency_unique" UNIQUE("organization_id","idempotency_key")
);
--> statement-breakpoint
CREATE INDEX "goods_receipt_po_idx" ON "goods_receipt" ("organization_id","purchase_order_id");--> statement-breakpoint
CREATE INDEX "goods_receipt_date_idx" ON "goods_receipt" ("organization_id","receipt_date");--> statement-breakpoint
CREATE INDEX "goods_receipt_line_grn_idx" ON "goods_receipt_line" ("goods_receipt_id");--> statement-breakpoint
CREATE INDEX "goods_receipt_line_po_line_idx" ON "goods_receipt_line" ("organization_id","purchase_order_line_id");--> statement-breakpoint
CREATE INDEX "purchase_order_org_idx" ON "purchase_order" ("organization_id");--> statement-breakpoint
CREATE INDEX "purchase_order_vendor_idx" ON "purchase_order" ("organization_id","vendor_id");--> statement-breakpoint
CREATE INDEX "purchase_order_status_idx" ON "purchase_order" ("organization_id","status");--> statement-breakpoint
CREATE INDEX "purchase_order_line_po_idx" ON "purchase_order_line" ("purchase_order_id","line_order");--> statement-breakpoint
CREATE INDEX "purchase_order_line_product_idx" ON "purchase_order_line" ("organization_id","product_id");--> statement-breakpoint
CREATE INDEX "vendor_org_idx" ON "vendor" ("organization_id");--> statement-breakpoint
CREATE INDEX "vendor_active_idx" ON "vendor" ("organization_id","active");--> statement-breakpoint
CREATE INDEX "vendor_email_idx" ON "vendor" ("organization_id","email");--> statement-breakpoint
CREATE INDEX "vendor_bill_vendor_idx" ON "vendor_bill" ("organization_id","vendor_id");--> statement-breakpoint
CREATE INDEX "vendor_bill_status_idx" ON "vendor_bill" ("organization_id","status");--> statement-breakpoint
CREATE INDEX "vendor_bill_outstanding_idx" ON "vendor_bill" ("organization_id","status","due_date");--> statement-breakpoint
CREATE INDEX "vendor_bill_period_idx" ON "vendor_bill" ("fiscal_period_id");--> statement-breakpoint
CREATE INDEX "vendor_bill_source_po_idx" ON "vendor_bill" ("organization_id","source_purchase_order_id");--> statement-breakpoint
CREATE INDEX "vendor_bill_line_bill_idx" ON "vendor_bill_line" ("vendor_bill_id","line_order");--> statement-breakpoint
CREATE INDEX "vendor_bill_line_po_line_idx" ON "vendor_bill_line" ("organization_id","purchase_order_line_id");--> statement-breakpoint
CREATE INDEX "vendor_bill_line_product_idx" ON "vendor_bill_line" ("organization_id","product_id");--> statement-breakpoint
CREATE INDEX "vendor_payment_bill_idx" ON "vendor_payment" ("organization_id","vendor_bill_id");--> statement-breakpoint
CREATE INDEX "vendor_payment_date_idx" ON "vendor_payment" ("organization_id","paid_at");