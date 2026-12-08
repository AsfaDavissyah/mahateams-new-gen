"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import type { MinusWorkdayUser } from "./detail-config";

/** Table of members with negative workday balance. */
export function DetailUsersTable({ users }: { users: MinusWorkdayUser[] }) {
  if (users.length === 0) {
    return <EmptyState title="No members with negative workday balance found." />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]">#</TableHead>
          <TableHead>Nama / Email</TableHead>
          <TableHead>Tipe Anggota</TableHead>
          <TableHead>Default Studio</TableHead>
          <TableHead className="text-center">Hutang Hari Kerja</TableHead>
          <TableHead>Periode Magang (Intern)</TableHead>
          <TableHead>Presensi Terakhir</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user, idx) => {
          const debtDays = Math.abs(user.workDayBalance);

          return (
            <TableRow key={user.id}>
              <TableCell className="text-muted-foreground text-xs">{idx + 1}</TableCell>
              <TableCell>
                <div className="font-medium text-sm">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.email}</div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={user.memberStatus === "INTERN" ? "secondary" : "outline"}
                    className="text-[10px] uppercase font-semibold"
                  >
                    {user.memberStatus}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{user.role}</span>
                </div>
              </TableCell>
              <TableCell className="text-xs font-medium">
                {user.defaultStudio?.name || "-"}
                {user.placementStudio && (
                  <span className="text-muted-foreground block text-[11px]">
                    Placement: {user.placementStudio.name}
                  </span>
                )}
              </TableCell>
              <TableCell className="text-center">
                <Badge className="bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-900 font-bold px-2.5 py-0.5">
                  -{debtDays} Days
                </Badge>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {user.memberStatus === "INTERN" && user.internStartDate ? (
                  <span>
                    {user.internStartDate.slice(0, 10)} to{" "}
                    {user.internEndDate ? user.internEndDate.slice(0, 10) : "End"}
                  </span>
                ) : (
                  "-"
                )}
              </TableCell>
              <TableCell className="text-xs">
                {user.lastAttendance ? (
                  <div>
                    <span className="font-medium">
                      {new Date(user.lastAttendance.attendanceDate).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      Status: {user.lastAttendance.status}
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">No attendance yet</span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
