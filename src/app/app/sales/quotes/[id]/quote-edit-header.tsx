import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  FileText,
  Send,
  XCircle,
} from "lucide-react";
import type { QuoteStatus } from "@/services/drizzle/schemas";
import { Button } from "@/components/ui/button";

interface EditQuoteHeaderProps {
  companyId: string;
  quoteNumber: string;
  customerName: string;
  status: QuoteStatus;
  isPending: boolean;
  onStatusChange: (status: QuoteStatus) => void;
  onConvert: () => void;
}

export function EditQuoteHeader({
  companyId: _companyId,
  quoteNumber,
  customerName,
  status,
  isPending,
  onStatusChange,
  onConvert,
}: EditQuoteHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Link href={`/app/sales/quotes`}>
          <Button variant="outline" size="icon" aria-label="Back to quotes">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <FileText className="h-6 w-6 text-primary" aria-hidden="true" />
            <span>Quote #{quoteNumber}</span>
          </h2>
          <p className="text-xs text-muted-foreground">Customer: {customerName}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {status === "draft" && (
          <Button size="sm" variant="outline" onClick={() => onStatusChange("sent")} disabled={isPending}>
            <Send className="mr-1 h-4 w-4" aria-hidden="true" /> Mark Sent
          </Button>
        )}
        {(status === "draft" || status === "sent") && (
          <>
            <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => onStatusChange("accepted")} disabled={isPending}>
              <CheckCircle className="mr-1 h-4 w-4" aria-hidden="true" /> Mark Accepted
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onStatusChange("declined")} disabled={isPending}>
              <XCircle className="mr-1 h-4 w-4" aria-hidden="true" /> Mark Declined
            </Button>
          </>
        )}
        {status === "accepted" && (
          <Button size="sm" className="bg-purple-600 text-white hover:bg-purple-700" onClick={onConvert} disabled={isPending}>
            <ArrowRight className="mr-1 h-4 w-4" aria-hidden="true" /> Convert to Order
          </Button>
        )}
      </div>
    </div>
  );
}

