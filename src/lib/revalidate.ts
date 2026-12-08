// Helper revalidate bernama — ganti 151 string path hardcoded (F4 §3).
// Path di sini SATU-SATUNYA tempat string route untuk revalidation.

import { revalidatePath } from "next/cache";
import { type AppRole, getDashboardPath } from "@/lib/auth";

export function revalidateDashboard(role: AppRole) {
  revalidatePath(getDashboardPath(role));
}

export function revalidatePersonalAttendance(role: AppRole) {
  revalidateDashboard(role);
  revalidatePath("/member/presensi");
  revalidateAttendanceRiwayat();
}

export function revalidateSettings() {
  revalidatePath("/settings");
}

export function revalidateSchedules() {
  revalidatePath("/schedules");
  revalidatePath("/member/schedules");
}

export function revalidateRoles() {
  revalidatePath("/roles");
}

export function revalidateAdminDashboard() {
  revalidatePath("/admin");
}

export function revalidateSuperAdmin() {
  revalidatePath("/super-admin");
}

export function revalidateAttendance() {
  revalidatePath("/member");
  revalidatePath("/member/presensi");
  revalidatePath("/member/presensi/riwayat");
  revalidatePath("/member/team");
  revalidatePath("/member/mood");
  revalidatePath("/laporan-presensi");
  revalidatePath("/admin");
  revalidatePath("/piket");
}

export function revalidateAttendanceRiwayat() {
  revalidatePath("/member/presensi/riwayat");
  revalidatePath("/laporan-presensi");
}

export function revalidateCalendar() {
  revalidatePath("/calendar");
}

export function revalidatePayslips() {
  revalidatePath("/super-admin/payslips");
  revalidatePath("/member/payslips");
}

export function revalidatePickets() {
  revalidatePath("/piket");
}

export function revalidateRequests() {
  revalidatePath("/member/requests");
  revalidatePath("/member/corrections");
  revalidatePath("/admin/requests");
}

export function revalidateStudios() {
  revalidatePath("/super-admin/studios");
  revalidatePath("/super-admin/placements");
  revalidatePath("/super-admin");
}

export function revalidateNotifications() {
  revalidatePath("/notifications");
}

export function revalidateLaporanWfh() {
  revalidatePath("/member/laporan-wfh");
}

export function revalidateArchivedAccounts() {
  revalidatePath("/super-admin/archived-accounts");
}

export function revalidateLogin() {
  revalidatePath("/login");
}

export function revalidateMood() {
  revalidatePath("/member/mood");
  revalidatePath("/member/team");
}
