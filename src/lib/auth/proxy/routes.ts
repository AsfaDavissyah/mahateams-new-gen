export const PROTECTED_PREFIXES = [
  "/member",
  "/admin",
  "/super-admin",
  "/roles",
  "/schedules",
  "/laporan-presensi",
  "/settings",
  "/profile",
  "/calendar",
  "/piket",
  "/notifications",
  "/checkout",
  "/payslip",
] as const;

/** Exact-match atau prefix-match (`/admin` juga cocok untuk `/admin/x`). */
export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

/**
 * Session cookie berformat `<sessionId>.<expiresAtMs>.<signature>`.
 * Valid kalau 3 bagian dan belum expired.
 */
export function isSessionShapeValid(raw: string | undefined): boolean {
  if (!raw) return false;

  try {
    const parts = raw.split(".");
    if (parts.length < 3) return false;

    const expiresAt = Number(parts[1]);
    return !Number.isNaN(expiresAt) && expiresAt >= Date.now();
  } catch {
    return false;
  }
}
