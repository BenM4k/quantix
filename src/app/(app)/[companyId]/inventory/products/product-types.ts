import type { Product } from "@/services/drizzle/schemas";
import type { ProductInput } from "@/lib/schemas/product";

export interface StockSummaryItem {
  quantityOnHand: string;
  averageCost: string;
}

export interface ProductsClientProps {
  companyId: string;
  products: Product[];
  totalProducts: number;
  stockSummaries?: Record<string, StockSummaryItem>;
  userRole: string;
}

export const DEFAULT_PRODUCT_INPUT: ProductInput = {
  sku: "",
  name: "",
  uom: "unit",
  sellPrice: 0,
  costPrice: 0,
  reorderThreshold: null,
  imageUrl: null,
  active: true,
};

export function toProductFormValues(product: Product): ProductInput {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    uom: product.uom,
    sellPrice: Number(product.sellPrice),
    costPrice: Number(product.costPrice),
    reorderThreshold: product.reorderThreshold
      ? Number(product.reorderThreshold)
      : null,
    imageUrl: product.imageUrl,
    active: product.active,
  };
}

export function fmtProductCurrency(v: string | number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(v) || 0);
}
