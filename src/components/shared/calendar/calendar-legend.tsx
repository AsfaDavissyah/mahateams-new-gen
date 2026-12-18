import { cn } from "@/lib/infra/utils";

export type CalendarLegendItem = {
  label: string;
  dotClass?: string;
  emoji?: string;
  textClass: string;
};

export const ATTENDANCE_LEGEND_ITEMS: CalendarLegendItem[] = [
  { label: "On Time", dotClass: "bg-emerald-500", textClass: "text-emerald-700 dark:text-emerald-400" },
  { label: "Late", dotClass: "bg-amber-500", textClass: "text-amber-700 dark:text-amber-400" },
  { label: "Alpha / Holiday", dotClass: "bg-rose-500", textClass: "text-rose-700 dark:text-rose-400" },
  { label: "WFH", dotClass: "bg-blue-500", textClass: "text-blue-700 dark:text-blue-400" },
  { label: "WFO", dotClass: "bg-zinc-400", textClass: "text-zinc-600 dark:text-zinc-400" },
];

export function CalendarLegend({
  items,
  hint,
  mobileOnly = "md",
}: {
  items: readonly CalendarLegendItem[];
  hint?: string;
  mobileOnly?: "sm" | "md" | "none";
}) {
  const visibility = mobileOnly === "sm" ? "sm:hidden" : mobileOnly === "md" ? "md:hidden" : "";
  return (
    <div className={cn(visibility, "mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px]")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {items.map((item) => (
          <span key={item.label} className={cn("inline-flex items-center gap-1 font-medium", item.textClass)}>
            {item.dotClass && <span className={cn("size-2 rounded-full", item.dotClass)} />}
            {item.emoji && <span>{item.emoji}</span>}
            {item.label}
          </span>
        ))}
      </div>
      {hint && <span className="text-zinc-500 dark:text-zinc-400">{hint}</span>}
    </div>
  );
}
