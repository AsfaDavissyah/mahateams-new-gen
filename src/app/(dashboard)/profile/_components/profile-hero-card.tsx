"use client";

import Link from "next/link";
import { Cake, Mail, Pencil, Phone } from "lucide-react";
import { useLayoutBg } from "@/components/providers/layout-bg-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/calendar/dates";
import { cn } from "@/lib/infra/utils";
import { ROLE_LABEL } from "@/lib/signals/labels";
import { getMood } from "@/lib/signals/moods";
import { getNegativeHeroSurface } from "./profile-theme";

export type ProfileHeroUser = {
  name: string;
  username: string | null;
  email: string;
  phoneNumber: string | null;
  birthDate: Date | null;
  role: string;
  memberStatus: string | null;
  currentMood: string;
  defaultStudio?: { name: string } | null;
};

export function ProfileHeroCard({
  user,
  onTimeRate,
  workDayBalance,
  annualLeaveBalance,
}: {
  user: ProfileHeroUser;
  onTimeRate: number;
  workDayBalance: number;
  annualLeaveBalance: number;
}) {
  const { activeConfig, activeMode, isHydrated } = useLayoutBg();
  const negative = isHydrated
    ? getNegativeHeroSurface(activeConfig, activeMode === "dark")
    : { isLightCard: false, style: undefined };

  const isLightCard = negative.isLightCard;
  const isCustomTheme = isHydrated && activeConfig.type !== "default";
  const mood = getMood(user.currentMood);
  const roleLabel = ROLE_LABEL[user.role] ?? user.role;

  const primaryText = isLightCard ? "text-zinc-950 dark:text-zinc-950" : "text-white dark:text-white";
  const mutedText = isLightCard ? "text-zinc-600 dark:text-zinc-600" : "text-zinc-300 dark:text-zinc-300";
  const chipClass = isLightCard
    ? "bg-black/8 hover:bg-black/12 text-zinc-950 dark:text-zinc-950 border-0"
    : "bg-white/15 hover:bg-white/20 text-white dark:text-white border-0";
  const panelClass = isLightCard
    ? "bg-black/5 border border-black/10 dark:border-black/10"
    : "bg-white/8 border border-white/15 dark:border-white/15";
  const borderClass = isLightCard ? "border-black/12 dark:border-black/12" : "border-white/15 dark:border-white/15";

  return (
    <Card
      style={isCustomTheme ? negative.style : undefined}
      className={cn(
        "shadow-md p-5 flex flex-col gap-5 transition-colors",
        primaryText,
        isLightCard
          ? "border border-zinc-200/80 dark:border-zinc-200/80"
          : "border border-zinc-800 dark:border-zinc-800",
        !isCustomTheme &&
          (isLightCard
            ? "bg-gradient-to-br from-white via-zinc-50 to-zinc-100"
            : "bg-gradient-to-br from-zinc-900 via-zinc-900 to-slate-800"),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <Badge className={cn("text-[10px] font-bold uppercase", chipClass)}>
            {roleLabel}
          </Badge>
          {user.defaultStudio?.name && (
            <Badge className={cn("text-[10px] font-semibold truncate max-w-[160px]", chipClass)}>
              {user.defaultStudio.name}
            </Badge>
          )}
        </div>
        <Link
          href="/settings"
          title="Edit profile in Settings"
          aria-label="Edit profile in Settings"
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors",
            isLightCard
              ? "bg-black/8 hover:bg-black/15 text-zinc-900"
              : "bg-white/15 hover:bg-white/25 text-white",
          )}
        >
          <Pencil className="size-3.5" />
        </Link>
      </div>

      <div className="flex flex-col items-center text-center gap-2">
        <div
          className={cn(
            "flex size-20 items-center justify-center rounded-full border-4 text-4xl shadow-inner select-none",
            isLightCard ? "border-black/10 bg-black/5" : "border-white/20 bg-white/10",
          )}
          title={`Mood: ${mood.label}`}
        >
          {mood.emoji}
        </div>
        <div className="min-w-0 max-w-full">
          <h2 className={cn("text-xl font-bold tracking-tight break-words", primaryText)}>{user.name}</h2>
          <p className={cn("text-xs font-medium mt-0.5 truncate", mutedText)}>
            {user.username ? `@${user.username}` : "@username-not-set"}
          </p>
        </div>
      </div>

      <div className={cn("rounded-xl p-3 flex flex-col gap-2 text-xs", panelClass)}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className={cn("inline-flex items-center gap-1.5 shrink-0", mutedText)}>
            <Phone className="size-3.5" /> Phone
          </span>
          <span className={cn("font-semibold tabular-nums truncate", primaryText)}>
            {user.phoneNumber || "Not set"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className={cn("inline-flex items-center gap-1.5 shrink-0", mutedText)}>
            <Cake className="size-3.5" /> Birthdate
          </span>
          <span className={cn("font-semibold tabular-nums truncate", primaryText)}>
            {user.birthDate ? formatDate(user.birthDate) : "Not set"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className={cn("inline-flex items-center gap-1.5 shrink-0", mutedText)}>
            <Mail className="size-3.5" /> Email
          </span>
          <span className={cn("font-semibold break-all text-right", primaryText)}>{user.email}</span>
        </div>
      </div>

      <div className={cn("grid grid-cols-3 gap-2 pt-3 border-t text-center", borderClass)}>
        <div>
          <p className={cn("text-[10px] font-medium", mutedText)}>On-Time Rate</p>
          <p className={cn("text-base sm:text-lg font-bold tabular-nums mt-0.5", primaryText)}>{onTimeRate}%</p>
        </div>
        <div>
          <p className={cn("text-[10px] font-medium", mutedText)}>Workday Bal.</p>
          <p className={cn("text-base sm:text-lg font-bold tabular-nums mt-0.5", primaryText)}>
            {workDayBalance > 0 ? `+${workDayBalance}` : workDayBalance}d
          </p>
        </div>
        <div>
          <p className={cn("text-[10px] font-medium", mutedText)}>
            {user.memberStatus === "TEAM" ? "Annual Leave" : "Status"}
          </p>
          <p className={cn("text-base sm:text-lg font-bold tabular-nums mt-0.5", primaryText)}>
            {user.memberStatus === "TEAM" ? `${annualLeaveBalance}d` : (user.memberStatus ?? "TEAM")}
          </p>
        </div>
      </div>
    </Card>
  );
}
