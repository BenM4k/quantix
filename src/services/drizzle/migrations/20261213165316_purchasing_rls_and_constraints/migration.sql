-- ============================================================
-- Purchasing & Accounts Payable: RLS & CHECK Constraints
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
--> statement-breakpoint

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
--> statement-breakpoint

DROP POLICY IF EXISTS vendor_tenant_policy ON vendor;
CREATE POLICY vendor_tenant_policy
ON vendor
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS purchase_order_tenant_policy ON purchase_order;
CREATE POLICY purchase_order_tenant_policy
ON purchase_order
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS purchase_order_line_tenant_policy ON purchase_order_line;
CREATE POLICY purchase_order_line_tenant_policy
ON purchase_order_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS goods_receipt_tenant_policy ON goods_receipt;
CREATE POLICY goods_receipt_tenant_policy
ON goods_receipt
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS goods_receipt_line_tenant_policy ON goods_receipt_line;
CREATE POLICY goods_receipt_line_tenant_policy
ON goods_receipt_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS vendor_bill_tenant_policy ON vendor_bill;
CREATE POLICY vendor_bill_tenant_policy
ON vendor_bill
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS vendor_bill_line_tenant_policy ON vendor_bill_line;
CREATE POLICY vendor_bill_line_tenant_policy
ON vendor_bill_line
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

DROP POLICY IF EXISTS vendor_payment_tenant_policy ON vendor_payment;
CREATE POLICY vendor_payment_tenant_policy
ON vendor_payment
USING (organization_id = current_organization_id())
WITH CHECK (organization_id = current_organization_id());
--> statement-breakpoint

-- Domain CHECK constraints
ALTER TABLE purchase_order_line
  ADD CONSTRAINT po_line_qty_ordered_pos CHECK (quantity_ordered > 0),
  ADD CONSTRAINT po_line_qty_received_non_neg CHECK (quantity_received >= 0),
  ADD CONSTRAINT po_line_qty_billed_non_neg CHECK (quantity_billed >= 0),
  ADD CONSTRAINT po_line_unit_cost_non_neg CHECK (unit_cost >= 0);
--> statement-breakpoint

ALTER TABLE goods_receipt_line
  ADD CONSTRAINT grn_line_qty_pos CHECK (quantity_received > 0),
  ADD CONSTRAINT grn_line_unit_cost_non_neg CHECK (unit_cost >= 0);
--> statement-breakpoint

ALTER TABLE vendor_bill
  ADD CONSTRAINT vendor_bill_amounts_non_neg CHECK (subtotal >= 0 AND tax_total >= 0 AND total >= 0);
--> statement-breakpoint

ALTER TABLE vendor_bill_line
  ADD CONSTRAINT vendor_bill_line_qty_pos CHECK (quantity > 0),
  ADD CONSTRAINT vendor_bill_line_price_non_neg CHECK (unit_price >= 0);
--> statement-breakpoint

ALTER TABLE vendor_payment
  ADD CONSTRAINT vendor_payment_amount_pos CHECK (amount > 0);
--> statement-breakpoint

-- Composite tenant foreign keys
ALTER TABLE purchase_order
  ADD CONSTRAINT po_vendor_tenant_fk FOREIGN KEY (organization_id, vendor_id) REFERENCES vendor(organization_id, id);
--> statement-breakpoint

ALTER TABLE purchase_order_line
  ADD CONSTRAINT po_line_po_tenant_fk FOREIGN KEY (organization_id, purchase_order_id) REFERENCES purchase_order(organization_id, id),
  ADD CONSTRAINT po_line_product_tenant_fk FOREIGN KEY (organization_id, product_id) REFERENCES product(organization_id, id);
--> statement-breakpoint

ALTER TABLE goods_receipt
  ADD CONSTRAINT grn_po_tenant_fk FOREIGN KEY (organization_id, purchase_order_id) REFERENCES purchase_order(organization_id, id),
  ADD CONSTRAINT grn_wh_tenant_fk FOREIGN KEY (organization_id, warehouse_id) REFERENCES warehouse(organization_id, id);
--> statement-breakpoint

ALTER TABLE goods_receipt_line
  ADD CONSTRAINT grn_line_grn_tenant_fk FOREIGN KEY (organization_id, goods_receipt_id) REFERENCES goods_receipt(organization_id, id),
  ADD CONSTRAINT grn_line_po_line_tenant_fk FOREIGN KEY (organization_id, purchase_order_line_id) REFERENCES purchase_order_line(organization_id, id),
  ADD CONSTRAINT grn_line_product_tenant_fk FOREIGN KEY (organization_id, product_id) REFERENCES product(organization_id, id);
--> statement-breakpoint

ALTER TABLE vendor_bill
  ADD CONSTRAINT vendor_bill_vendor_tenant_fk FOREIGN KEY (organization_id, vendor_id) REFERENCES vendor(organization_id, id);
--> statement-breakpoint

ALTER TABLE vendor_bill_line
  ADD CONSTRAINT vendor_bill_line_bill_tenant_fk FOREIGN KEY (organization_id, vendor_bill_id) REFERENCES vendor_bill(organization_id, id);
--> statement-breakpoint

ALTER TABLE vendor_payment
  ADD CONSTRAINT vendor_payment_bill_tenant_fk FOREIGN KEY (organization_id, vendor_bill_id) REFERENCES vendor_bill(organization_id, id);
