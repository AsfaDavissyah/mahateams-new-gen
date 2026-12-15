import Link from "next/link";
import { ArrowRight, Brush, Building2, ClipboardList, Clock3, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SectionCard } from "@/components/shared/card/section-card";
import { TableCard } from "@/components/shared/card/table-card";
import type { getSuperAdminDashboardData } from "@/data/super-admin-dashboard";
import { cn } from "@/lib/infra/utils";

type DashboardData = Awaited<ReturnType<typeof getSuperAdminDashboardData>>;

/** Studio summary table alongside live operations, workday balance, and today's picket cards. */
export function SuperAdminOperationsGrid({ data }: { data: DashboardData }) {
  const studioNames = Array.from(new Set(data.picketToday.map((p) => p.studio.name)));

  return (
    <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
      <TableCard
        title="Studio Summary"
        description="Super Admin centrally monitors data across all active studios."
        icon={Building2}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Studio</TableHead>
              <TableHead>Radius</TableHead>
              <TableHead>Admin</TableHead>
              <TableHead>Member</TableHead>
              <TableHead>Placement</TableHead>
              <TableHead>Attendance This Month</TableHead>
              <TableHead>Outside Radius</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.studioRows.map((studio) => (
              <TableRow key={studio.id}>
                <TableCell className="font-medium">
                  <div className="text-zinc-900 dark:text-zinc-100">{studio.name}</div>
                  {studio.address && (
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">{studio.address}</div>
                  )}
                </TableCell>
                <TableCell>{studio.radiusMeters} m</TableCell>
                <TableCell>{studio.studioAdmins}</TableCell>
                <TableCell>{studio.studioMembers}</TableCell>
                <TableCell>{studio.activePlacements}</TableCell>
                <TableCell>{studio.attendanceThisMonth}</TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "shadow-none px-2 py-0.5 border",
                      studio.outsideRadius > 0
                        ? "bg-orange-100 dark:bg-orange-950/50 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-900"
                        : "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
                    )}
                  >
                    {studio.outsideRadius}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>

      <div className="space-y-4">
        <SectionCard
          title="Live Operations & Monitoring"
          description="Latest verification statistics and geofence warnings."
          icon={ShieldAlert}
        >
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10">
              <div className="space-y-0.5">
                <p className="font-bold text-zinc-700 dark:text-zinc-300 text-xs flex items-center gap-1">
                  <ClipboardList className="size-3 text-zinc-400" />
                  PENDING REQUESTS
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Awaiting Owner approval</p>
              </div>
              <Link
                href="/admin/requests"
                className="rounded-full bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/30 dark:hover:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold px-3 py-1 text-xs transition-colors flex items-center gap-0.5"
              >
                {data.pendingRequests} Requests
                <ArrowRight className="size-3" />
              </Link>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10">
              <div className="space-y-0.5">
                <p className="font-bold text-zinc-700 dark:text-zinc-300 text-xs flex items-center gap-1">
                  <ShieldAlert className="size-3 text-zinc-400" />
                  SOFT WARNING GEOFENCE
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Out-of-radius attendance this month</p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "px-2.5 py-0.5 font-semibold text-xs shadow-none border",
                  data.outsideRadiusThisMonth > 0
                    ? "bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-900"
                    : "bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800",
                )}
              >
                {data.outsideRadiusThisMonth} Times
              </Badge>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 p-3">
              <p className="font-bold text-zinc-700 dark:text-zinc-300 text-xs flex items-center gap-1">
                <Clock3 className="size-3 text-zinc-400" />
                WORKDAY BALANCE
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Replacement debt, surplus, and cleared members.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-md border border-red-200 bg-red-50 p-2 text-center dark:border-red-900 dark:bg-red-950/20">
                  <div className="text-lg font-bold text-red-700 dark:text-red-300">{data.workDayBalanceSummary.debt}</div>
                  <div className="text-[10px] font-semibold text-red-700 dark:text-red-300">Minus</div>
                </div>
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{data.workDayBalanceSummary.surplus}</div>
                  <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">Surplus</div>
                </div>
                <div className="rounded-md border border-zinc-200 bg-white p-2 text-center dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-lg font-bold text-zinc-700 dark:text-zinc-300">{data.workDayBalanceSummary.settled}</div>
                  <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Cleared</div>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                Total active debt: <span className="font-semibold text-red-700 dark:text-red-300">{data.workDayBalanceSummary.totalDebtDays} days</span>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Today's Picket Duty" description="Active picket schedules for Kipa & Mahative today." icon={Brush}>
          {data.picketToday.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">There are no picket duty officers assigned for today.</p>
          ) : (
            <div className="space-y-3">
              {studioNames.map((studioName) => {
                const studioPickets = data.picketToday.filter((p) => p.studio.name === studioName);
                return (
                  <div key={studioName} className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/10 space-y-2">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-150 uppercase tracking-wider">Studio: {studioName}</p>
                    <div className="space-y-1.5 pl-2 text-xs">
                      {studioPickets.map((p) => (
                        <div key={p.id} className="text-zinc-750 dark:text-zinc-350">
                          • <span className="font-medium text-zinc-850 dark:text-zinc-205">{p.user.name}</span>
                          {p.note && <span className="text-[10px] text-zinc-500 italic block pl-3">Note: &ldquo;{p.note}&rdquo;</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </section>
  );
}
