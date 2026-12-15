import type * as React from "react";

export const FIELD_TOOLTIPS: Record<string, string> = {
  Name: "The official display name of this record.",
  "Company Name":
    "Legal or trading name of your organization shown on invoices, statements, and workspaces.",
  "Workspace Slug":
    "URL-safe unique identifier for your organization. Leave blank to auto-generate.",
  "Business Model":
    "Tailors onboarding defaults and operational hints for Service, Retail, or Manufacturing workflows.",
  "Default Tax / VAT Name":
    "Optional default sales tax label (e.g. VAT, GST, Sales Tax) applied to new products and invoices.",
  "Tax Rate (%)":
    "Percentage rate (0–100) for your default tax rule.",
  "Primary Warehouse":
    "Default stock location created for inventory movements and order fulfillment.",
  "Warehouse Address":
    "Optional street address or city for your primary warehouse.",
  "Primary Cash / Bank Account":
    "Default cash or bank account linked to GL account 1010 for recording customer payments.",
  "Warehouse Name *":
    "Unique descriptive identifier for this warehouse location.",
  Address:
    "Physical address or location coordinates of the warehouse facility.",
  "User Email Address *":
    "Primary email address used for login and notifications.",
  "Assign Role *":
    "Determines system permissions and access scope for this user.",
  "Organization Role":
    "Role assignment governing operational capabilities within this organization.",
  "Base Currency":
    "Primary accounting currency used for default transaction posting and valuation.",
  "Date Format":
    "Preferred date display format across screens and exported reports.",
  "Fiscal Year Start Month":
    "Beginning month for company annual financial reporting periods.",
  "Fiscal Year Start Day (1-28)":
    "Starting day of the month for annual financial period anchor.",
  "SKU *":
    "Stock Keeping Unit — unique alphanumeric code identifying this item.",
  SKU: "Stock Keeping Unit — unique alphanumeric code identifying this item.",
  "Name *": "Descriptive name of the product or item.",
  "UOM *":
    "Unit of Measure (e.g. PCS, KG, LTR, BOX) used for inventory tracking.",
  UOM: "Unit of Measure (e.g. PCS, KG, LTR, BOX) used for inventory tracking.",
  "Sell Price ($) *":
    "Default selling price charged to customers before taxes.",
  "Sell Price ($)": "Default selling price charged to customers before taxes.",
  "Cost Price ($) *":
    "Unit cost used for inventory valuation and cost of goods sold calculations.",
  "Cost Price ($)":
    "Unit cost used for inventory valuation and cost of goods sold calculations.",
  "Low-Stock Alert Threshold (Optional)":
    "Minimum stock level triggering low-stock warning indicators.",
  "Low-Stock Alert Threshold":
    "Minimum stock level triggering low-stock warning indicators.",
  "Customer / Company Name *":
    "Legal business or individual customer name for invoicing.",
  "Customer Name":
    "Legal business or individual customer name for invoicing.",
  Email: "Contact email address for sending quotes, orders, and invoices.",
  Phone: "Primary telephone number for business contact.",
  "Tax ID / VAT Registration":
    "Tax registration number displayed on formal tax invoices.",
  "Tax ID": "Tax registration number displayed on formal tax invoices.",
  "Payment Terms (Days) *":
    "Allowed payment window in days from invoice issuance date.",
  "Payment Terms (Days)":
    "Allowed payment window in days from invoice issuance date.",
  "Customer *": "Selected customer associated with this sales document.",
  "Quote Date *": "Issue date of the quote.",
  "Expiry Date": "Validity date limit after which this quote expires.",
  "Order Date *": "Date on which the sales order was formally placed.",
  "Payment Amount ($) *":
    "Monetary amount being collected against this invoice balance.",
  "Payment Method *":
    "Payment instrument (Bank Transfer, Credit Card, Cash, Check).",
  "Reason for Void *": "Required audit log explanation for voiding this invoice.",
  "Unit Price ($) *": "Agreed unit price for this order item.",
  "Qty *": "Quantity of item specified.",
  Description: "Line item memo or specific customer instructions.",
  Notes: "Internal comments or customer-facing terms and conditions.",
  "Account Code": "Unique numerical code in the Chart of Accounts ledger.",
  "Account Name": "Title of the ledger account.",
  "Account Type":
    "Accounting classification (Asset, Liability, Equity, Revenue, Expense).",
  "Debit ($)": "Debit entry amount to be posted to this account.",
  "Credit ($)": "Credit entry amount to be posted to this account.",
};

export function getFieldTooltipText(
  children: React.ReactNode,
  id?: string,
): string {
  let labelText = "";
  if (typeof children === "string") {
    labelText = children.trim();
  } else if (Array.isArray(children)) {
    labelText = children
      .map((child) => (typeof child === "string" ? child : ""))
      .join("")
      .trim();
  }

  if (labelText && FIELD_TOOLTIPS[labelText]) {
    return FIELD_TOOLTIPS[labelText];
  }

  const cleanLabel = labelText.replace(/\*/g, "").trim();
  if (cleanLabel && FIELD_TOOLTIPS[cleanLabel]) {
    return FIELD_TOOLTIPS[cleanLabel];
  }
  if (cleanLabel) {
    return `Specifies the ${cleanLabel.toLowerCase()} for this record.`;
  }
  if (id) {
    return `Field value for ${id.replace(/[-_]/g, " ")}.`;
  }
  return "Input field parameter for this form.";
}
