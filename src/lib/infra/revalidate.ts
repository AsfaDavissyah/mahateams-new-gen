// Helper revalidate bernama — ganti 151 string path hardcoded (F4 §3) + cache tags (Data Cache).
// Path di sini SATU-SATUNYA tempat string route untuk revalidation.

import { revalidatePath } from "next/cache";
import { type AppRole, getDashboardPath } from "@/lib/auth/auth";
import { CACHE_TAGS, expireTag } from "@/lib/infra/cache-tags";

export function revalidateDashboard(role: AppRole, userId?: string) {
  revalidatePath(getDashboardPath(role));
  if (userId) {
    expireTag(CACHE_TAGS.userSession(userId), CACHE_TAGS.qrCard(userId));
  }
}

export function revalidatePersonalAttendance(role: AppRole, userId?: string) {
  revalidateDashboard(role, userId);
  revalidatePath("/member/presensi");
  revalidateAttendanceRiwayat();
  expireTag(userId ? CACHE_TAGS.userSession(userId) : CACHE_TAGS.userSessions);
}

export function revalidateSettings() {
  revalidatePath("/settings");
  expireTag(
    CACHE_TAGS.systemSettings,
    CACHE_TAGS.studios,
    CACHE_TAGS.workdayRules,
    CACHE_TAGS.userSessions,
    CACHE_TAGS.qrCards
  );
}

export function revalidateSchedules() {
  revalidatePath("/schedules");
  revalidatePath("/member/schedules");
  expireTag(CACHE_TAGS.calendar);
}

export function revalidateRoles() {
  revalidatePath("/roles");
  expireTag(CACHE_TAGS.userSessions, CACHE_TAGS.qrCards);
}

export function revalidateAdminDashboard() {
  revalidatePath("/admin");
  expireTag(CACHE_TAGS.announcements, CACHE_TAGS.notificationsAll);
}

export function revalidateSuperAdmin() {
  revalidatePath("/super-admin");
}

export function revalidateAttendance(userId?: string) {
  revalidatePath("/member");
  revalidatePath("/member/presensi");
  revalidatePath("/member/presensi/riwayat");
  revalidatePath("/member/team");
  revalidatePath("/member/mood");
  revalidatePath("/laporan-presensi");
  revalidatePath("/admin");
  revalidatePath("/piket");
  expireTag(userId ? CACHE_TAGS.userSession(userId) : CACHE_TAGS.userSessions);
}

export function revalidateAttendanceRiwayat() {
  revalidatePath("/member/presensi/riwayat");
  revalidatePath("/laporan-presensi");
}

export function revalidateCalendar() {
  revalidatePath("/calendar");
  expireTag(CACHE_TAGS.calendar, CACHE_TAGS.workdayRules);
}

export function revalidatePayslips(userId?: string) {
  revalidatePath("/super-admin/payslips");
  revalidatePath("/member/payslips");
  expireTag(userId ? CACHE_TAGS.notifications(userId) : CACHE_TAGS.notificationsAll);
}

export function revalidatePickets(userId?: string) {
  revalidatePath("/piket");
  expireTag(userId ? CACHE_TAGS.notifications(userId) : CACHE_TAGS.notificationsAll);
}

export function revalidateRequests() {
  revalidatePath("/member/requests");
  revalidatePath("/member/corrections");
  revalidatePath("/admin/requests");
  expireTag(CACHE_TAGS.userSessions, CACHE_TAGS.notificationsAll);
}

export function revalidateStudios() {
  revalidatePath("/super-admin/studios");
  revalidatePath("/super-admin/placements");
  revalidatePath("/super-admin");
  expireTag(
    CACHE_TAGS.studios,
    CACHE_TAGS.workdayRules,
    CACHE_TAGS.userSessions,
    CACHE_TAGS.qrCards
  );
}

export function revalidateNotifications(userId?: string) {
  revalidatePath("/notifications");
  expireTag(userId ? CACHE_TAGS.notifications(userId) : CACHE_TAGS.notificationsAll);
}

export function revalidateLaporanWfh() {
  revalidatePath("/member/laporan-wfh");
}

export function revalidateArchivedAccounts() {
  revalidatePath("/super-admin/archived-accounts");
  expireTag(CACHE_TAGS.userSessions, CACHE_TAGS.qrCards);
}

export function revalidateLogin() {
  revalidatePath("/login");
}

export function revalidateMood(userId?: string) {
  revalidatePath("/member/mood");
  revalidatePath("/member/team");
  expireTag(userId ? CACHE_TAGS.userSession(userId) : CACHE_TAGS.userSessions);
}
