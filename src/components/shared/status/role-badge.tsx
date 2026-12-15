import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL, ROLE_STYLE, labelOf } from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

/** Badge role user (F5.4). */
export function RoleBadge({ role, className }: { role: string; className?: string }) {
  return (
    <Badge className={cn(ROLE_STYLE[role], className)}>
      {labelOf(ROLE_LABEL, role)}
    </Badge>
  );
}
