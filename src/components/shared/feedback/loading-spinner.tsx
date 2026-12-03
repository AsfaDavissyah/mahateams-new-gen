import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Spinner standar — ganti 57 ad-hoc spinner (F5.4). */
export function LoadingSpinner({
  size = 16,
  label,
  className,
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 text-zinc-500 dark:text-zinc-400", className)}
    >
      <Loader2 className="animate-spin" style={{ width: size, height: size }} />
      {label && <span className="text-sm">{label}</span>}
      <span className="sr-only">Loading</span>
    </span>
  );
}
