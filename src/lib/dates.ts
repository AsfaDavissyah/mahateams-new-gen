// Helper tanggal pure (F5.2) — timezone eksplisit per fungsi.
// Field `@db.Date` Prisma (attendanceDate, Request.startDate, dll) → UTC.

export type ReportRangeParams = {
  /** Date range mode: "YYYY-MM-DD" */
  from?: string;
  to?: string;
  /** Month range mode: "YYYY-MM" */
  fromMonth?: string;
  toMonth?: string;
  /** Legacy single month: "YYYY-MM" */
  month?: string;
};

export type ReportRange = {
  start: Date;
  endExclusive: Date;
  label: string;
};

const RANGE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Label range singkat "Mar 1 – Mar 31, 2026". */
export function formatRangeLabel(start: Date, endExclusive: Date): string {
  const endInclusive = new Date(endExclusive.getTime() - 24 * 60 * 60 * 1000);
  const fmt = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${fmt.format(start)} – ${fmt.format(endInclusive)}`;
}

/** Label bulan Indonesia: "Desember 2026". */
export function formatMonthLabel(month: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

/** Range bulan UTC: { start: 1 Agu, endExclusive: 1 Sep }. */
export function getMonthRange(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const endExclusive = new Date(Date.UTC(year, monthNumber, 1));

  return { start, endExclusive };
}

/**
 * Resolve range laporan dari URL params.
 * Prioritas: from/to > fromMonth/toMonth > month > bulan berjalan (Jakarta).
 */
export function resolveReportRange(params: ReportRangeParams): ReportRange {
  const isValidDate = (v: string) =>
    RANGE_KEY_RE.test(v) && !Number.isNaN(new Date(`${v}T00:00:00.000Z`).getTime());

  if (
    params.from &&
    params.to &&
    isValidDate(params.from) &&
    isValidDate(params.to)
  ) {
    const start = new Date(`${params.from}T00:00:00.000Z`);
    // End exclusive dari hari "to" yang dipilih, jadi +1 hari.
    const endExclusive = new Date(
      new Date(`${params.to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000
    );
    if (start <= endExclusive) {
      return {
        start,
        endExclusive,
        label: formatRangeLabel(start, endExclusive),
      };
    }
  }

  if (
    params.fromMonth &&
    params.toMonth &&
    MONTH_KEY_RE.test(params.fromMonth) &&
    MONTH_KEY_RE.test(params.toMonth) &&
    params.fromMonth <= params.toMonth
  ) {
    const [ty, tm] = params.toMonth.split("-").map(Number);
    const start = new Date(`${params.fromMonth}-01T00:00:00.000Z`);
    const endExclusive = new Date(Date.UTC(ty, tm, 1));
    if (start < endExclusive) {
      const endInclusive = new Date(Date.UTC(ty, tm - 1, 1));
      return {
        start,
        endExclusive,
        label: formatRangeLabel(start, endInclusive),
      };
    }
  }

  const legacy = params.month && MONTH_KEY_RE.test(params.month)
    ? params.month
    : undefined;

  // Fallback: bulan berjalan (Jakarta).
  const now = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
  const activeMonth = legacy ?? now;
  const { start, endExclusive } = getMonthRange(activeMonth);
  return { start, endExclusive, label: formatRangeLabel(start, endExclusive) };
}
