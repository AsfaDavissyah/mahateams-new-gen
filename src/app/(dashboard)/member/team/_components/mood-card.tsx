import { Smile, Clock, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getMood } from "@/lib/signals/moods";

export type TeamMoodUser = {
  id: string;
  name: string;
  role: string;
  defaultStudio: { name: string } | null;
  placements: Array<{ studio: { name: string } | null }>;
  todayAttendance: {
    mood: string | null;
    moodNote: string | null;
    workMode: string;
  } | null;
};

function WorkModeBadge({ mode }: { mode: string }) {
  return (
    <Badge
      variant="secondary"
      className={`text-[10px] font-semibold px-2 py-0.5 border-0 shrink-0 ${
        mode === "WFH"
          ? "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-bold"
          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
      }`}
    >
      {mode}
    </Badge>
  );
}

function AdminRoleBadge({ role }: { role: string }) {
  if (role !== "ADMIN") return null;
  return (
    <Badge variant="secondary" className="text-[10px] font-semibold px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-0 shrink-0">
      Admin
    </Badge>
  );
}

export function TeamMoodSections({
  sharedMoodUsers,
  pendingMoodUsers,
  notCheckedInUsers,
}: {
  sharedMoodUsers: TeamMoodUser[];
  pendingMoodUsers: TeamMoodUser[];
  notCheckedInUsers: TeamMoodUser[];
}) {
  return (
    <>
      {sharedMoodUsers.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Smile className="size-4 text-emerald-600" />
            Colleagues&apos; Mood Today ({sharedMoodUsers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sharedMoodUsers.map((u) => {
              const mood = getMood(u.todayAttendance?.mood);
              return (
                <Card key={u.id} className="shadow-none border border-zinc-200 dark:border-zinc-800 hover:shadow-md transition-all flex flex-col justify-between">
                  <CardHeader className="p-4 pb-3 flex flex-row items-center gap-3">
                    <div className={`size-12 rounded-full flex items-center justify-center text-2xl shrink-0 border select-none ${mood.bgColor} ${mood.borderColor}`}>
                      {mood.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-sm text-zinc-950 dark:text-zinc-50 truncate" title={u.name}>{u.name}</h4>
                        <AdminRoleBadge role={u.role} />
                      </div>
                      <p className="text-[10px] text-zinc-500 truncate">{u.defaultStudio?.name ?? "No studio assigned"}</p>
                      {u.placements?.[0]?.studio?.name && (
                        <Badge variant="outline" className="text-[9px] font-medium px-2 py-0.5 bg-amber-50/70 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/60 shadow-xs mt-0.5">
                          Placed at {u.placements[0].studio.name}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0 flex-grow flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Mood:</span>
                          <span className={`text-xs font-semibold px-2 py-0.2 rounded border ${mood.bgColor} ${mood.borderColor} ${mood.textColor}`}>
                            {mood.label}
                          </span>
                        </div>
                        <WorkModeBadge mode={u.todayAttendance?.workMode ?? "WFO"} />
                      </div>
                      <div className="text-xs text-zinc-650 dark:text-zinc-350 italic bg-zinc-50 dark:bg-zinc-900/40 p-2.5 rounded-lg border border-zinc-100 dark:border-zinc-800/60 min-h-[60px] flex items-center">
                        {u.todayAttendance?.moodNote ? `"${u.todayAttendance.moodNote}"` : "No status message."}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {pendingMoodUsers.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Clock className="size-4 text-amber-600" />
            Checked In, Mood Not Shared Yet ({pendingMoodUsers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {pendingMoodUsers.map((u) => (
              <Card key={u.id} className="shadow-none border border-zinc-200 dark:border-zinc-800 opacity-90">
                <CardHeader className="p-4 pb-3 flex flex-row items-center gap-3">
                  <div className="size-10 rounded-full flex items-center justify-center text-lg shrink-0 border bg-zinc-100 dark:bg-zinc-800 text-zinc-400 select-none">👤</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-bold text-sm text-zinc-950 dark:text-zinc-50 truncate" title={u.name}>{u.name}</h4>
                      <AdminRoleBadge role={u.role} />
                      <div className="ml-auto"><WorkModeBadge mode={u.todayAttendance?.workMode ?? "WFO"} /></div>
                    </div>
                    <p className="text-[10px] text-zinc-500 truncate">{u.defaultStudio?.name ?? "No studio assigned"}</p>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <span className="text-xs text-zinc-400 italic">Not shared yet</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {notCheckedInUsers.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
            <UserX className="size-4" />
            Not Checked In Yet Today ({notCheckedInUsers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {notCheckedInUsers.map((u) => (
              <div key={u.id} className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/20 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate">{u.name}</p>
                    <AdminRoleBadge role={u.role} />
                  </div>
                  <p className="text-[10px] text-zinc-400 truncate">{u.defaultStudio?.name}</p>
                </div>
                <Badge variant="outline" className="text-[9px] text-zinc-400 border-zinc-200 dark:border-zinc-800">Not checked in</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
