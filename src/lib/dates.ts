// Helper tanggal pure (F5.2) — timezone eksplisit per fungsi.
// Field `@db.Date` Prisma (attendanceDate, Request.startDate, dll) → UTC.

/** Label range singkat "Mar 1 – Mar 31, 2026". */
export function formatRangeLabel(start: Date, endExclusive: Date): string {
  const endInclusive = new Date(endExclusive.getTime() - 24 * 60 * 60 * 1000);
  const fmt = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return `${fmt.format(start)} – ${fmt.format(endInclusive)}`;
}

/** Label bulan Indonesia: "Desember 2026". */
export function formatMonthLabel(month: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00.000Z`)
  );
}

/** Range bulan UTC: { start: 1 Agu, endExclusive: 1 Sep }. */
export function getMonthRange(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, monthNumber - 1, 1)),
    endExclusive: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

/** Tanggal Date-only UTC dari key "YYYY-MM-DD". */
export function utcDateFromKey(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

/** Format `@db.Date` UTC: "08 Dec 2026" (atau "Tue, 08 Dec 2026"). */
export function formatDate(value: Date | string | null | undefined, weekday = false): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    ...(weekday ? { weekday: "short" } : {}),
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

/** Format timestamp Jakarta: "08 Dec 2026, 10:30 AM". */
export function formatDateTimeJakarta(value: Date | string | null | undefined): string {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}
