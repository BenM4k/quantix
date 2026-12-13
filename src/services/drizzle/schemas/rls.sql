-- ============================================================
-- Enable & Force Row-Level Security on All Tenant Tables
-- ============================================================

ALTER TABLE company_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_profile FORCE ROW LEVEL SECURITY;
ALTER TABLE company_feature ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_feature FORCE ROW LEVEL SECURITY;

ALTER TABLE fiscal_year ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiscal_year FORCE ROW LEVEL SECURITY;
ALTER TABLE fiscal_period ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiscal_period FORCE ROW LEVEL SECURITY;
ALTER TABLE numbering_sequence ENABLE ROW LEVEL SECURITY;
ALTER TABLE numbering_sequence FORCE ROW LEVEL SECURITY;
ALTER TABLE tax_rate ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_rate FORCE ROW LEVEL SECURITY;

ALTER TABLE ledger_account ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_account FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_entry ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entry FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_line FORCE ROW LEVEL SECURITY;
ALTER TABLE bank_account ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_account FORCE ROW LEVEL SECURITY;

ALTER TABLE warehouse ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse FORCE ROW LEVEL SECURITY;
ALTER TABLE product ENABLE ROW LEVEL SECURITY;
ALTER TABLE product FORCE ROW LEVEL SECURITY;
ALTER TABLE stock_ledger_entry ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_ledger_entry FORCE ROW LEVEL SECURITY;
ALTER TABLE product_stock_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_stock_summary FORCE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustment ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustment FORCE ROW LEVEL SECURITY;

ALTER TABLE customer ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer FORCE ROW LEVEL SECURITY;
ALTER TABLE quote ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote FORCE ROW LEVEL SECURITY;
ALTER TABLE quote_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_line FORCE ROW LEVEL SECURITY;
ALTER TABLE sales_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_order FORCE ROW LEVEL SECURITY;
ALTER TABLE sales_order_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_order_line FORCE ROW LEVEL SECURITY;
ALTER TABLE invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice FORCE ROW LEVEL SECURITY;
ALTER TABLE invoice_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_line FORCE ROW LEVEL SECURITY;
ALTER TABLE payment ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment FORCE ROW LEVEL SECURITY;
ALTER TABLE credit_note ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_note FORCE ROW LEVEL SECURITY;

ALTER TABLE department ENABLE ROW LEVEL SECURITY;
ALTER TABLE department FORCE ROW LEVEL SECURITY;
ALTER TABLE attachment ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachment FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log FORCE ROW LEVEL SECURITY;

-- ============================================================
-- Tenant policy helper
-- ============================================================

CREATE OR REPLACE FUNCTION current_organization_id()
RETURNS text
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(
        current_setting(
            'app.organization_id',
            true
        ),
        ''
    );
$$;

-- ============================================================
-- Company
-- ============================================================

DROP POLICY IF EXISTS company_profile_tenant_policy ON company_profile;
CREATE POLICY company_profile_tenant_policy
ON company_profile
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS company_feature_tenant_policy ON company_feature;
CREATE POLICY company_feature_tenant_policy
ON company_feature
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS fiscal_year_tenant_policy ON fiscal_year;
CREATE POLICY fiscal_year_tenant_policy
ON fiscal_year
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS fiscal_period_tenant_policy ON fiscal_period;
CREATE POLICY fiscal_period_tenant_policy
ON fiscal_period
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS numbering_sequence_tenant_policy ON numbering_sequence;
CREATE POLICY numbering_sequence_tenant_policy
ON numbering_sequence
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS tax_rate_tenant_policy ON tax_rate;
CREATE POLICY tax_rate_tenant_policy
ON tax_rate
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Accounting
-- ============================================================

DROP POLICY IF EXISTS ledger_account_tenant_policy ON ledger_account;
CREATE POLICY ledger_account_tenant_policy
ON ledger_account
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS journal_entry_tenant_policy ON journal_entry;
CREATE POLICY journal_entry_tenant_policy
ON journal_entry
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS journal_entry_line_tenant_policy ON journal_entry_line;
CREATE POLICY journal_entry_line_tenant_policy
ON journal_entry_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS bank_account_tenant_policy ON bank_account;
CREATE POLICY bank_account_tenant_policy
ON bank_account
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Inventory
-- ============================================================

DROP POLICY IF EXISTS warehouse_tenant_policy ON warehouse;
CREATE POLICY warehouse_tenant_policy
ON warehouse
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS product_tenant_policy ON product;
CREATE POLICY product_tenant_policy
ON product
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS stock_ledger_tenant_policy ON stock_ledger_entry;
CREATE POLICY stock_ledger_tenant_policy
ON stock_ledger_entry
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS product_stock_summary_tenant_policy ON product_stock_summary;
CREATE POLICY product_stock_summary_tenant_policy
ON product_stock_summary
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS stock_adjustment_tenant_policy ON stock_adjustment;
CREATE POLICY stock_adjustment_tenant_policy
ON stock_adjustment
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Sales
-- ============================================================

DROP POLICY IF EXISTS customer_tenant_policy ON customer;
CREATE POLICY customer_tenant_policy
ON customer
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS quote_tenant_policy ON quote;
CREATE POLICY quote_tenant_policy
ON quote
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS quote_line_tenant_policy ON quote_line;
CREATE POLICY quote_line_tenant_policy
ON quote_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS sales_order_tenant_policy ON sales_order;
CREATE POLICY sales_order_tenant_policy
ON sales_order
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS sales_order_line_tenant_policy ON sales_order_line;
CREATE POLICY sales_order_line_tenant_policy
ON sales_order_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS invoice_tenant_policy ON invoice;
CREATE POLICY invoice_tenant_policy
ON invoice
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS invoice_line_tenant_policy ON invoice_line;
CREATE POLICY invoice_line_tenant_policy
ON invoice_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS payment_tenant_policy ON payment;
CREATE POLICY payment_tenant_policy
ON payment
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS credit_note_tenant_policy ON credit_note;
CREATE POLICY credit_note_tenant_policy
ON credit_note
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Future
-- ============================================================

DROP POLICY IF EXISTS department_tenant_policy ON department;
CREATE POLICY department_tenant_policy
ON department
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS attachment_tenant_policy ON attachment;
CREATE POLICY attachment_tenant_policy
ON attachment
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Audit
-- ============================================================

DROP POLICY IF EXISTS audit_log_tenant_policy ON audit_log;
CREATE POLICY audit_log_tenant_policy
ON audit_log
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

-- ============================================================
-- Purchasing & Accounts Payable
-- ============================================================

ALTER TABLE vendor ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor FORCE ROW LEVEL SECURITY;
ALTER TABLE purchase_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order FORCE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_line FORCE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt FORCE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt_line FORCE ROW LEVEL SECURITY;
ALTER TABLE vendor_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_bill FORCE ROW LEVEL SECURITY;
ALTER TABLE vendor_bill_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_bill_line FORCE ROW LEVEL SECURITY;
ALTER TABLE vendor_payment ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_payment FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vendor_tenant_policy ON vendor;
CREATE POLICY vendor_tenant_policy
ON vendor
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS purchase_order_tenant_policy ON purchase_order;
CREATE POLICY purchase_order_tenant_policy
ON purchase_order
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS purchase_order_line_tenant_policy ON purchase_order_line;
CREATE POLICY purchase_order_line_tenant_policy
ON purchase_order_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS goods_receipt_tenant_policy ON goods_receipt;
CREATE POLICY goods_receipt_tenant_policy
ON goods_receipt
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS goods_receipt_line_tenant_policy ON goods_receipt_line;
CREATE POLICY goods_receipt_line_tenant_policy
ON goods_receipt_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS vendor_bill_tenant_policy ON vendor_bill;
CREATE POLICY vendor_bill_tenant_policy
ON vendor_bill
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS vendor_bill_line_tenant_policy ON vendor_bill_line;
CREATE POLICY vendor_bill_line_tenant_policy
ON vendor_bill_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());

DROP POLICY IF EXISTS vendor_payment_tenant_policy ON vendor_payment;
CREATE POLICY vendor_payment_tenant_policy
ON vendor_payment
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
