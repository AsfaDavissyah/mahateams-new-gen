import { Smile } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DailySignalsBanner } from "@/components/daily-signals-banner";
import { PageHeader } from "@/components/shared/page-header";
import { getActivePlacementStudioId, getTeamMoodMembers } from "@/data/signals";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance-time";
import { requireUser } from "@/lib/auth";
import { getDailySignals } from "@/lib/daily-signals";
import { MOODS } from "@/lib/moods";
import { TeamMoodSections } from "./_components/mood-card";

export const dynamic = "force-dynamic";

export default async function TeamMoodPage() {
  const currentUser = await requireUser();
  const targetStudioId = await getActivePlacementStudioId(currentUser.id, currentUser.defaultStudioId);
  const todayDate = dateOnlyFromKey(getJakartaDateKey(new Date()));

  const [users, dailySignals] = await Promise.all([
    getTeamMoodMembers(currentUser.role, targetStudioId, todayDate),
    getDailySignals({
      id: currentUser.id,
      role: currentUser.role,
      defaultStudioId: currentUser.defaultStudioId,
      activeStudioId: targetStudioId,
    }),
  ]);

  const usersWithAttendance = users.map((u) => ({ ...u, todayAttendance: u.attendanceRecords[0] ?? null }));
  const checkedInUsers = usersWithAttendance.filter((u) => u.todayAttendance && (u.todayAttendance.checkInAt || u.todayAttendance.status === "WFH"));
  const sharedMoodUsers = checkedInUsers.filter((u) => u.todayAttendance?.mood && u.todayAttendance.mood.trim() !== "");
  const pendingMoodUsers = checkedInUsers.filter((u) => !u.todayAttendance?.mood || u.todayAttendance.mood.trim() === "");
  const notCheckedInUsers = usersWithAttendance.filter((u) => !u.todayAttendance || (!u.todayAttendance.checkInAt && u.todayAttendance.status !== "WFH"));

  const moodCounts = sharedMoodUsers.reduce((acc, u) => {
    const key = (u.todayAttendance?.mood ?? "NEUTRAL").toUpperCase();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <>
      <PageHeader badge="Kolega Mood" title="Team Mood" description="See how your colleagues are feeling today based on daily attendance records." />
      <div className="space-y-6">
        <DailySignalsBanner signals={dailySignals} currentUserId={currentUser.id} userRole={currentUser.role} />
        <Card className="shadow-none border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-zinc-900 dark:text-zinc-50">
              <Smile className="size-4 text-blue-700 dark:text-blue-400" />
              Today&apos;s Mood Overview
            </CardTitle>
            <CardDescription className="text-xs">
              {sharedMoodUsers.length} out of {users.length} colleagues shared their mood today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => {
                const count = moodCounts[m.key] || 0;
                if (count === 0) return null;
                return (
                  <div key={m.key} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${m.bgColor} ${m.borderColor} ${m.textColor}`}>
                    <span>{m.emoji}</span>
                    <span>{m.label}</span>
                    <span className="bg-white/60 dark:bg-zinc-950/40 px-1.5 py-0.2 rounded-full text-[10px]">{count}</span>
                  </div>
                );
              })}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400">
                <span>📢</span>
                <span>{sharedMoodUsers.length}/{users.length} Shared</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <TeamMoodSections
          sharedMoodUsers={sharedMoodUsers}
          pendingMoodUsers={pendingMoodUsers}
          notCheckedInUsers={notCheckedInUsers}
        />
      </div>
    </>
  );
}
