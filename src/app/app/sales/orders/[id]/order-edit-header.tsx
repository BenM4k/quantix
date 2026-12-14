import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import type { OrderStatus } from "@/services/drizzle/schemas";
import { Button } from "@/components/ui/button";

interface EditOrderHeaderProps {
  companyId: string;
  orderNumber: string;
  customerName: string;
  status: OrderStatus;
  isPending: boolean;
  onStatusChange: (status: OrderStatus) => void;
  onConvert: () => void;
}

export function EditOrderHeader({
  companyId: _companyId,
  orderNumber,
  customerName,
  status,
  isPending,
  onStatusChange,
  onConvert,
}: EditOrderHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Link href={`/app/sales/orders`}>
          <Button variant="outline" size="icon" aria-label="Back to orders">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ShoppingBag className="h-6 w-6 text-primary" aria-hidden="true" />
            <span>Order #{orderNumber}</span>
          </h2>
          <p className="text-xs text-muted-foreground">Customer: {customerName}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {status === "draft" && (
          <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700" onClick={() => onStatusChange("confirmed")} disabled={isPending}>
            <CheckCircle className="mr-1 h-4 w-4" aria-hidden="true" /> Confirm Order
          </Button>
        )}
        {status === "confirmed" && (
          <Button size="sm" className="bg-purple-600 text-white hover:bg-purple-700" onClick={onConvert} disabled={isPending}>
            <ArrowRight className="mr-1 h-4 w-4" aria-hidden="true" /> Convert to Invoice
          </Button>
        )}
        {(status === "draft" || status === "confirmed") && (
          <Button size="sm" variant="destructive" onClick={() => onStatusChange("cancelled")} disabled={isPending}>
            <XCircle className="mr-1 h-4 w-4" aria-hidden="true" /> Cancel Order
          </Button>
        )}
      </div>
    </div>
  );
}

