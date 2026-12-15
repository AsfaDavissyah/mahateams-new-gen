import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/infra/utils";

const toneStyles = {
  info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300",
  success:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
  warning:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
  danger:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
  neutral:
    "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300",
} as const;

export type InfoBannerTone = keyof typeof toneStyles;

/** Banner info/notice dalam konten (F5.4). */
export function InfoBanner({
  tone = "info",
  title,
  description,
  icon: Icon,
  action,
}: {
  tone?: InfoBannerTone;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm",
        toneStyles[tone]
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {description && <p className="mt-0.5 opacity-80">{description}</p>}
      </div>
      {action}
    </div>
  );
}
