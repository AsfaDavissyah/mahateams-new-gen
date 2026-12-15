import { Badge } from "@/components/ui/badge";
import { WORK_MODE_LABEL, WORK_MODE_STYLE, labelOf } from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

/** Badge mode kerja WFO/WFH (F5.4). */
export function WorkModeBadge({
  mode,
  fallback = "-",
  className,
}: {
  mode: string | null | undefined;
  fallback?: string;
  className?: string;
}) {
  if (!mode) {
    return <span className="text-xs text-zinc-400">{fallback}</span>;
  }

  return (
    <Badge className={cn(WORK_MODE_STYLE[mode], className)}>
      {labelOf(WORK_MODE_LABEL, mode)}
    </Badge>
  );
}
