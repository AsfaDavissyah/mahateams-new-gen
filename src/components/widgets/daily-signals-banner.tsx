"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { DailySignals } from "@/lib/signals/daily-signals";
import { getMood } from "@/lib/signals/moods";
import { Calendar, Smile, Sparkles, GraduationCap, ArrowRight, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ConfettiTrigger } from "@/components/widgets/confetti-trigger";
import { cn } from "@/lib/infra/utils";

type Props = {
  signals: DailySignals;
  currentUserId?: string;
  userRole?: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  className?: string;
};

const eventTypeLabels: Record<string, string> = {
  NATIONAL_HOLIDAY: "National Holiday",
  COMPANY_LEAVE: "Company Leave",
  REGULAR_OFF_DAY: "Regular Off Day",
  REPLACEMENT_WORKDAY: "Replacement Workday",
  STUDIO_EVENT: "Studio Event",
};

export function DailySignalsBanner({ signals, currentUserId, userRole, className }: Props) {
  const [expandedInterns, setExpandedInterns] = useState(false);
  const { birthdays: rawBirthdays, moodSummary, events, internExpirations = [] } = signals;

  // Filter out current user to prevent duplicate birthday card if personal card is shown
  const filteredBirthdays = currentUserId
    ? rawBirthdays.filter((b) => b.id !== currentUserId)
    : rawBirthdays;

  const hasRawBirthdays = rawBirthdays.length > 0;
  const hasFilteredBirthdays = filteredBirthdays.length > 0;
  const hasEvents = events.length > 0;
  const hasMoodSummary = moodSummary.sharedMoodCount > 0 && moodSummary.mostCommonMood;
  const hasInternExpirations = internExpirations.length > 0;

  if (!hasRawBirthdays && !hasEvents && !hasMoodSummary && !hasInternExpirations) {
    return null;
  }

  const overdueCount = internExpirations.filter((i) => i.isOverdue).length;
  const graceCount = internExpirations.filter((i) => i.isGracePeriod).length;
  const todayCount = internExpirations.filter((i) => i.daysRemaining === 0).length;
  const upcomingCount = internExpirations.filter((i) => i.daysRemaining > 0).length;
  const canManageRoles = userRole === "SUPER_ADMIN" || userRole === "ADMIN";
  const isMemberView = userRole === "MEMBER" || !canManageRoles;

  return (
    <div className={`space-y-3 mb-6 ${className ?? ""}`}>
      {/* Trigger confetti when any studio colleague has a birthday today */}
      {hasRawBirthdays && <ConfettiTrigger preset="fireworks" storageKey="colleague_birthday_confetti" />}

      {/* Birthday Signal Banner for colleagues */}
      {hasFilteredBirthdays && (
        <div className="rounded-xl border border-pink-200 dark:border-pink-900/60 bg-pink-50/80 dark:bg-pink-950/30 p-4 text-sm text-pink-900 dark:text-pink-200 flex items-start gap-3.5 shadow-xs transition-all">
          <span className="text-2xl select-none leading-none pt-0.5">🎂</span>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-pink-950 dark:text-pink-100 flex items-center gap-1.5">
              <span>Birthdays Today!</span>
              <Sparkles className="size-3.5 text-pink-600 dark:text-pink-400" />
            </h4>
            <div className="mt-1 text-xs text-pink-800 dark:text-pink-300 space-y-0.5">
              {filteredBirthdays.map((b) => (
                <div key={b.id} className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-pink-950 dark:text-pink-100">{b.name}</span>
                  {b.defaultStudioName && (
                    <span className="text-[10px] bg-pink-100 dark:bg-pink-900/50 px-2 py-0.2 rounded-full font-medium text-pink-700 dark:text-pink-300">
                      {b.defaultStudioName}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-pink-700 dark:text-pink-400 mt-1.5 italic">
              Don&apos;t forget to send them your warm wishes today! 🎉
            </p>
          </div>
        </div>
      )}

      {/* Event Studio Signal Banner */}
      {hasEvents && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3.5 shadow-xs">
          <Calendar className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-amber-950 dark:text-amber-100">
              Today&apos;s Studio Agenda & Events
            </h4>
            <div className="mt-1.5 space-y-1">
              {events.map((e) => (
                <div key={e.id} className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="font-semibold text-amber-900 dark:text-amber-100">{e.title}</span>
                  <Badge variant="outline" className="text-[10px] bg-amber-100 dark:bg-amber-900/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                    {eventTypeLabels[e.type] ?? e.type}
                  </Badge>
                  {e.studioName && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                      ({e.studioName})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mood Summary Signal */}
      {hasMoodSummary && moodSummary.mostCommonMood && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 p-3.5 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <Smile className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>
              <strong>{moodSummary.sharedMoodCount}</strong> out of {moodSummary.totalCheckedIn} checked-in colleagues shared their mood.
            </span>
          </div>
          {(() => {
            const moodDef = getMood(moodSummary.mostCommonMood);
            return (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-zinc-500 text-[10px] uppercase font-bold">Most common:</span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${moodDef.bgColor} ${moodDef.borderColor} ${moodDef.textColor}`}>
                  <span>{moodDef.emoji}</span>
                  <span>{moodDef.label}</span>
                </span>
              </div>
            );
          })()}
        </div>
      )}

      {/* Intern Duration & Offboarding Signal Banner (Progressive Disclosure) */}
      {hasInternExpirations && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/80 dark:bg-indigo-950/30 p-3.5 sm:p-4 text-sm text-indigo-950 dark:text-indigo-200 flex items-start gap-3 sm:gap-3.5 shadow-xs transition-all">
          <GraduationCap className="size-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-sm text-indigo-950 dark:text-indigo-100 flex items-center gap-1.5 flex-wrap">
                    <span>{isMemberView ? "My Internship Duration & Offboarding Notice" : "Internship Offboarding & Duration Notice"}</span>
                    {!isMemberView && (
                      <span className="text-[11px] font-normal text-indigo-600 dark:text-indigo-400">
                        ({internExpirations.length} total)
                      </span>
                    )}
                  </h4>

                  {/* Urgency Summary Pills (Hidden for Member role) */}
                  {!isMemberView && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {overdueCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-200 dark:bg-rose-950 text-rose-950 dark:text-rose-200 border border-rose-300 dark:border-rose-700 flex items-center gap-1 animate-pulse">
                          <AlertCircle className="size-2.5" />
                          {overdueCount} Overdue
                        </span>
                      )}
                      {graceCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 flex items-center gap-1 animate-pulse">
                          <AlertCircle className="size-2.5" />
                          {graceCount} Grace Period
                        </span>
                      )}
                      {todayCount > 0 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                          {todayCount} Ends Today
                        </span>
                      )}
                      {upcomingCount > 0 && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                          {upcomingCount} Ending Soon
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!isMemberView && (
                  <p className="text-xs text-indigo-800/80 dark:text-indigo-300/80 leading-relaxed">
                    {internExpirations.length} intern account{internExpirations.length > 1 ? "s" : ""} reaching duration end date or in grace period. Please review to extend period or promote to team.
                  </p>
                )}
              </div>

              {!isMemberView && (
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto pt-1 sm:pt-0 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpandedInterns(!expandedInterns)}
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" }),
                      "h-7 text-xs font-semibold px-2.5 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center justify-center gap-1 cursor-pointer flex-1 sm:flex-initial"
                    )}
                  >
                    <span>{expandedInterns ? "Hide Details" : `View Details (${internExpirations.length})`}</span>
                    {expandedInterns ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  </button>

                  <Link
                    href="/roles"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-7 text-xs font-semibold px-2.5 border-indigo-200 dark:border-indigo-800 bg-white/80 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-900 dark:text-indigo-200 flex items-center justify-center gap-1 flex-1 sm:flex-initial whitespace-nowrap"
                    )}
                  >
                    <span>Review All in Roles</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              )}
            </div>

            {/* Accordion Content (Visible for Member, or when Admin toggles open) */}
            {(isMemberView || expandedInterns) && (
              <div className="space-y-1.5 mt-3 pt-3 border-t border-indigo-100 dark:border-indigo-900/40">
                {internExpirations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs bg-white/70 dark:bg-indigo-950/40 p-2.5 rounded-lg border border-indigo-100 dark:border-indigo-900/40"
                  >
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-indigo-950 dark:text-indigo-100">{item.name}</span>
                      <span className="text-zinc-400">•</span>
                      <span className="text-indigo-700 dark:text-indigo-300 text-[11px]">
                        {item.program} ({item.institution})
                      </span>
                      {item.defaultStudioName && (
                        <>
                          <span className="text-zinc-400">•</span>
                          <span className="text-[10px] text-zinc-500 font-medium">Studio: {item.defaultStudioName}</span>
                        </>
                      )}
                      {item.mentorName && (
                        <>
                          <span className="text-zinc-400">•</span>
                          <span className="text-[10px] text-zinc-500 font-medium">Mentor: {item.mentorName}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-indigo-100/60 dark:border-indigo-900/40">
                      {item.isOverdue ? (
                        <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5 bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border-rose-300 dark:border-rose-700 animate-pulse">
                          Overdue ({Math.abs(item.daysRemaining)}d past)
                        </Badge>
                      ) : item.isGracePeriod ? (
                        <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse">
                          Grace Period Day {Math.min(3, Math.abs(item.daysRemaining))}/3
                        </Badge>
                      ) : item.daysRemaining === 0 ? (
                        <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                          Ends Today
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800">
                          {item.daysRemaining} Day{item.daysRemaining > 1 ? "s" : ""} Left
                        </Badge>
                      )}

                      {!isMemberView && (
                        <Link
                          href={`/roles?search=${encodeURIComponent(item.name)}`}
                          className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 inline-flex items-center gap-0.5 ml-1 transition-colors"
                        >
                          <span>Manage</span>
                          <ArrowRight className="size-2.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}

                {/* Explanatory Note / Footer */}
                {isMemberView ? (
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-2 italic">
                    Please ensure all your project deliverables and handover tasks are finalized with your mentor before your end date.
                  </p>
                ) : (
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400 italic pt-1">
                    Accounts will auto-deactivate after 3-day grace period if not promoted to Team or extended.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
