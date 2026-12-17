import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/infra/utils";

const toneStyles = {
  default: "text-foreground",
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
  /** Class warna langsung (prioritas di atas `tone`) — buat metric map dinamis. */
  color,
  href,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  tone?: StatCardTone;
  color?: string;
  href?: string;
  hint?: string;
  className?: string;
}) {
  const valueColor = color ?? toneStyles[tone];

  const body = (
    <Card className={cn("shadow-none p-0 gap-0", className)}>
      <CardContent className="flex items-center justify-between gap-2 sm:gap-3 px-3 py-3 sm:px-4 sm:py-4">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-muted-foreground flex items-center gap-1.5 sm:gap-2">
            {Icon && <Icon className="size-3.5 sm:size-4 shrink-0" />}
            <span className="truncate">{label}</span>
          </p>
          <p className={cn("mt-1 text-xl sm:text-2xl font-bold tracking-tight tabular-nums", valueColor)}>
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} prefetch={false} className="block transition-opacity hover:opacity-80">
        {body}
      </Link>
    );
  }

  return body;
}
