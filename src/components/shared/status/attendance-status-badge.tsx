import { Badge } from "@/components/ui/badge";
import {
  ATTENDANCE_STATUS_LABEL,
  ATTENDANCE_STATUS_STYLE,
  labelOf,
} from "@/lib/signals/labels";
import { cn } from "@/lib/infra/utils";

/** Badge status presensi — label & warna dari lib/labels (F5.4). */
export function AttendanceStatusBadge({
  status,
  size = "default",
  withDot = false,
}: {
  status: string;
  size?: "default" | "sm";
  withDot?: boolean;
}) {
  return (
    <Badge
      className={cn(
        ATTENDANCE_STATUS_STYLE[status] ?? ATTENDANCE_STATUS_STYLE.OFF_DAY,
        size === "sm" && "text-[11px] px-1.5"
      )}
    >
      {withDot && (
        <span
          data-icon="inline-start"
          className="size-1.5 rounded-full bg-current"
        />
      )}
      {labelOf(ATTENDANCE_STATUS_LABEL, status)}
    </Badge>
  );
}
