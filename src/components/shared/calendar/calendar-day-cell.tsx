"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/infra/utils";

const TONE_CLASSES = {
  default: "bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800",
  off: "bg-zinc-100/80 dark:bg-zinc-900 border-zinc-200/50 dark:border-zinc-800/50",
  optional: "bg-sky-100/60 dark:bg-sky-950/20 border-sky-300/40 dark:border-sky-950/40",
  wfh: "bg-blue-50/40 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-900/50",
  event: "bg-amber-50/20 dark:bg-amber-500/5 border-zinc-200/80 dark:border-zinc-800",
} as const;

export type CalendarDayCellTone = keyof typeof TONE_CLASSES;

export function CalendarDayCell({
  dayNumber,
  tone = "default",
  isToday = false,
  isSelectedMobile = false,
  mobileBreakpoint = "md",
  cellHeightClass = "min-h-[54px] sm:min-h-[96px]",
  mobileBadge,
  mobileTopRight,
  onSelect,
  onDesktopSelect,
  disabled = false,
  ariaLabel,
  desktopHeaderRight,
  children,
}: {
  dayNumber: number;
  tone?: CalendarDayCellTone;
  isToday?: boolean;
  isSelectedMobile?: boolean;
  mobileBreakpoint?: "sm" | "md";
  cellHeightClass?: string;
  mobileBadge?: { dotClass: string; pillClass: string; label: string } | null;
  mobileTopRight?: ReactNode;
  onSelect?: () => void;
  onDesktopSelect?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  desktopHeaderRight?: ReactNode;
  children?: ReactNode;
}) {
  const isMuted = tone === "off";
  const mobileOnlyClass = mobileBreakpoint === "sm" ? "sm:hidden" : "md:hidden";
  const desktopOnlyClass = mobileBreakpoint === "sm" ? "hidden sm:flex" : "hidden md:flex";
  const selectedRingClass = mobileBreakpoint === "sm" ? "ring-2 ring-blue-500 sm:ring-0" : "ring-2 ring-blue-500 md:ring-0";
  const dayNumberClass = cn(
    "text-xs font-bold tabular-nums",
    isToday ? "text-blue-600 dark:text-blue-400 font-extrabold" : isMuted ? "text-zinc-400 dark:text-zinc-600" : "text-zinc-900 dark:text-zinc-100",
  );

  const mobileBody = (
    <>
      <div className="flex items-center justify-center gap-0.5 w-full">
        <span className={dayNumberClass}>{dayNumber}</span>
        {mobileTopRight}
      </div>
      {mobileBadge && (
        <div className="flex flex-col items-center gap-0.5 max-w-full">
          <span className={cn("size-1.5 rounded-full", mobileBadge.dotClass)} />
          <span className={cn("text-[7.5px] font-bold px-1 py-0.5 rounded leading-none truncate max-w-full", mobileBadge.pillClass)}>
            {mobileBadge.label}
          </span>
        </div>
      )}
    </>
  );

  const desktopClick = onDesktopSelect ?? (onSelect && !disabled && mobileBreakpoint === "sm" ? onSelect : undefined);

  return (
    <div
      className={cn(
        cellHeightClass,
        "p-1 sm:p-2 rounded-xl border flex flex-col justify-between transition-all relative group",
        TONE_CLASSES[tone],
        onSelect && !disabled && "hover:border-sky-400 dark:hover:border-sky-950 hover:shadow-xs",
        isToday && "ring-1 ring-sky-600/40 dark:ring-sky-950 border-sky-300/80 shadow-2xs",
        isSelectedMobile && selectedRingClass,
      )}
    >
      {onSelect ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onSelect}
          aria-label={ariaLabel}
          className={cn(
            mobileOnlyClass,
            "flex flex-col items-center justify-between w-full h-full py-0.5",
            disabled ? "cursor-default" : "cursor-pointer active:scale-[0.98]",
          )}
        >
          {mobileBody}
        </button>
      ) : (
        <div className={cn(mobileOnlyClass, "flex flex-col items-center justify-between w-full h-full py-0.5")}>
          {mobileBody}
        </div>
      )}

      <div
        onClick={desktopClick}
        className={cn(desktopOnlyClass, "flex-col justify-between h-full w-full", desktopClick && "cursor-pointer")}
      >
        <div className="flex items-start justify-between gap-1">
          <span className={dayNumberClass}>{dayNumber}</span>
          {desktopHeaderRight}
        </div>
        {children}
      </div>
    </div>
  );
}
