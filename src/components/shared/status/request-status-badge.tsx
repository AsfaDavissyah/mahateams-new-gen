import { Badge } from "@/components/ui/badge";
import { REQUEST_STATUS_LABEL, REQUEST_STATUS_STYLE, labelOf } from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

/** Badge status pengajuan: Pending/Approved/Rejected (F5.4). */
export function RequestStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <Badge className={cn(REQUEST_STATUS_STYLE[status], className)}>
      {labelOf(REQUEST_STATUS_LABEL, status)}
    </Badge>
  );
}
