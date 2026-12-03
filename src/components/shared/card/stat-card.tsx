import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const toneStyles = {
  default: "text-zinc-950 dark:text-zinc-50",
  blue: "text-blue-700 dark:text-blue-400",
  emerald: "text-emerald-700 dark:text-emerald-400",
  amber: "text-amber-700 dark:text-amber-400",
  red: "text-red-700 dark:text-red-400",
  violet: "text-violet-700 dark:text-violet-400",
  sky: "text-sky-700 dark:text-sky-400",
} as const;

export type StatCardTone = keyof typeof toneStyles;

/** Kartu KPI ringkas: label + nilai besar + ikon. Komposisi, bukan primitif baru. */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
  href,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  tone?: StatCardTone;
  href?: string;
  hint?: string;
}) {
  const body = (
    <Card className="shadow-none p-0 gap-0">
      <CardContent className="flex items-center justify-between gap-3 px-4 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
            {label}
          </p>
          <p className={cn("mt-1 text-2xl font-bold tracking-tight", toneStyles[tone])}>
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{hint}</p>
          )}
        </div>
        {Icon && (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
            <Icon className="size-5 text-zinc-500 dark:text-zinc-400" />
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <a href={href} className="block transition-opacity hover:opacity-80">
        {body}
      </a>
    );
  }

  return body;
}
