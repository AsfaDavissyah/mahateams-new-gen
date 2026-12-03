// Pesan toast presensi bersama (F5.3) — sebelumnya duplikat di
// member/page.tsx + admin/page.tsx (11 baris × 2).

export const attendanceSuccessMessages: Record<string, string> = {
  checkin: "Successfully checked in WFH!",
  checkout: "Successfully checked out WFH!",
  done: "Today's attendance has been completed.",
  "qr-created": "Personal QR card generated successfully.",
};

export const attendanceErrorMessages: Record<string, string> = {
  studio: "Placement studio not found.",
  mode: "Today's schedule is not configured for WFH.",
  "missing-checkout":
    "You have not checked out on the previous day. Please submit an attendance correction.",
};
