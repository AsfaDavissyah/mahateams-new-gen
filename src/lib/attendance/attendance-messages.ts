// Pesan toast presensi bersama (F5.3)

export const attendanceSuccessMessages: Record<string, string> = {
  checkin: "Successfully checked in WFH!",
  checkout: "Successfully checked out WFH!",
  done: "Today's attendance has been completed.",
  "qr-created": "Personal QR card generated successfully.",
};

export const attendanceErrorMessages: Record<string, string> = {
  studio: "Placement studio not found.",
  mode: "Today's schedule is not configured for WFH.",
};

export const attendanceWarningMessages: Record<string, string> = {
  "missed-checkout":
    "Reminder: You missed check-out on a previous workday. You can submit a correction in Attendance History.",
};
