import type { ReactNode } from "react";
import { dayLabels as DEFAULT_DAY_LABELS } from "@/lib/calendar/calendar";
import { cn } from "@/lib/infra/utils";

export function CalendarGridFrame({
  dayLabels = DEFAULT_DAY_LABELS,
  optionalDayIndices = [],
  leadingBlanks = [],
  trailingBlanks = [],
  cellHeightClass = "min-h-[54px] sm:min-h-[96px]",
  headerSlot,
  footerSlot,
  bare = false,
  className,
  children,
}: {
  dayLabels?: readonly string[];
  optionalDayIndices?: readonly number[];
  leadingBlanks?: readonly number[] | number;
  trailingBlanks?: readonly number[];
  cellHeightClass?: string;
  headerSlot?: ReactNode;
  footerSlot?: ReactNode;
  bare?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const blankNums = typeof leadingBlanks === "number"
    ? Array.from({ length: leadingBlanks }, () => null)
    : leadingBlanks;
  const startsMonday = dayLabels[0]?.toLowerCase().startsWith("mon");

  return (
    <div
      className={cn(
        !bare && "rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md shadow-sm p-2.5 sm:p-5",
        className,
      )}
    >
      {headerSlot}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[10px] sm:text-xs font-bold text-zinc-400 uppercase tracking-wider">
        {dayLabels.map((label, idx) => {
          const dow = startsMonday ? (idx + 1) % 7 : idx;
          const isOpt = optionalDayIndices.includes(dow);
          return (
            <div key={label} className="py-1">
              <span>{label}</span>
              {isOpt && <span className="text-[9px] text-sky-500 ml-1 lowercase">(opt)</span>}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2 font-sans">
        {blankNums.map((dayNum, idx) => (
          <div
            key={`prev-blank-${idx}`}
            className={cn(
              cellHeightClass,
              "p-1 sm:p-2 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-100/70 dark:bg-zinc-900/70 flex flex-col justify-between select-none pointer-events-none",
            )}
          >
            {dayNum !== null && (
              <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600 tabular-nums">{dayNum}</span>
            )}
          </div>
        ))}

        {children}

        {trailingBlanks.map((dayNum, idx) => (
          <div
            key={`next-blank-${idx}`}
            className={cn(
              cellHeightClass,
              "p-1 sm:p-2 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-100/70 dark:bg-zinc-900/70 flex flex-col justify-between select-none pointer-events-none",
            )}
          >
            <span className="text-xs font-semibold text-zinc-400/80 dark:text-zinc-600 tabular-nums">{dayNum}</span>
          </div>
        ))}
      </div>

      {footerSlot}
    </div>
  );
}
