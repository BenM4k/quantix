import { ROLE_PERMISSIONS } from "@/services/better-auth/permissions";

/**
 * Synchronous/utility helper to check if a user with a role can perform an action.
 * Action format can be "resource:action" (e.g. "product:create", "user:invite", "warehouse:edit").
 * Pure TypeScript function safe for both Client and Server Components, backed by the
 * single-source-of-truth ROLE_PERMISSIONS map in `src/services/better-auth/permissions.ts`.
 */
export function canX(
  userOrRole: { role?: string } | string | null | undefined,
  _company: { id: string } | null | undefined,
  action: string,
): boolean {
  if (!userOrRole) return false;
  const role = typeof userOrRole === "string" ? userOrRole : userOrRole.role || "staff";

  let resource = "";
  let act = "";

  if (action.includes(":")) {
    [resource, act] = action.split(":");
  } else {
    resource = action;
    act = "view";
  }

  // Normalize legacy resource & action aliases
  if (resource === "user") resource = "member";
  if (resource === "warehouse") resource = "settings";
  if (resource === "journal_entry") resource = "journal";
  if (resource === "vendor_bill") resource = "vendorBill";
  if (resource === "purchase_order") resource = "purchaseOrder";
  if (resource === "vendor_payment") resource = "vendorPayment";
  if (act === "edit") act = "update";

  const roleGrant = ROLE_PERMISSIONS[role];
  if (!roleGrant) return false;

  const allowedActions = roleGrant[resource];
  if (!allowedActions) return false;

  return allowedActions.includes(act);
}
