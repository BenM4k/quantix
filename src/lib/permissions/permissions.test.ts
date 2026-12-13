import { describe, expect, it } from "vitest";
import { canX } from "@/lib/permissions";

const company = { id: "org-1" };

describe("canX RBAC matrix", () => {
  it("denies staff from accounting mutations, voids, payments, settings, and member admin", () => {
    const forbiddenForStaff = [
      "journal_entry:create",
      "journal_entry:reverse",
      "journal:post",
      "period:close",
      "account:create",
      "account:edit",
      "invoice:void",
      "invoice:delete",
      "payment:record",
      "company:manage",
      "settings:update",
      "warehouse:edit",
      "user:invite",
      "user:remove",
      "user:update-role",
      "vendor:create",
      "vendorBill:create",
      "vendorBill:void",
      "vendorPayment:record",
    ];

    for (const action of forbiddenForStaff) {
      expect(canX("staff", company, action), `staff should be denied ${action}`).toBe(
        false,
      );
    }
  });

  it("allows staff day-to-day operational and read actions", () => {
    const allowedForStaff = [
      "invoice:create",
      "invoice:view",
      "quote:create",
      "quote:edit",
      "order:create",
      "order:edit",
      "stock:adjust",
      "stock:view",
      "customer:create",
      "customer:view",
      "product:view",
      "report:view",
      "journal_entry:view",
      "period:view",
      "account:view",
      "vendor:view",
      "purchaseOrder:create",
      "purchaseOrder:receive",
      "vendorBill:view",
      "vendorPayment:view",
    ];

    for (const action of allowedForStaff) {
      expect(canX("staff", company, action), `staff should be allowed ${action}`).toBe(
        true,
      );
    }
  });

  it("allows accountant financial actions while denying member/settings/company mutations", () => {
    const allowed = [
      "journal_entry:create",
      "journal_entry:reverse",
      "period:close",
      "invoice:void",
      "payment:record",
      "account:create",
      "account:edit",
      "vendor:create",
      "vendorBill:create",
      "vendorBill:void",
      "vendorPayment:record",
      "report:view",
    ];
    const denied = [
      "user:invite",
      "user:remove",
      "settings:update",
      "warehouse:edit",
      "company:manage",
      "company:delete",
      "product:delete",
    ];

    for (const action of allowed) {
      expect(canX("accountant", company, action)).toBe(true);
    }
    for (const action of denied) {
      expect(canX("accountant", company, action)).toBe(false);
    }
  });

  it("denies admin from deleting company or transferring ownership", () => {
    expect(canX("admin", company, "company:manage")).toBe(true);
    expect(canX("admin", company, "user:invite")).toBe(true);
    expect(canX("admin", company, "company:delete")).toBe(false);
    expect(canX("admin", company, "company:transfer-ownership")).toBe(false);
  });

  it("allows owner and platformAdmin full company ownership actions", () => {
    for (const role of ["owner", "platformAdmin"] as const) {
      expect(canX(role, company, "company:delete")).toBe(true);
      expect(canX(role, company, "company:transfer-ownership")).toBe(true);
    }
  });

  it("denies unknown roles, missing users, and unknown resources/actions", () => {
    expect(canX(null, company, "invoice:view")).toBe(false);
    expect(canX(undefined, company, "invoice:view")).toBe(false);
    expect(canX("guest", company, "invoice:view")).toBe(false);
    expect(canX("owner", company, "unknown_resource:view")).toBe(false);
    expect(canX("owner", company, "invoice:unknown_action")).toBe(false);
  });
});
