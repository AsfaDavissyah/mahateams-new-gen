// Resolve range laporan dari URL params (F5.2).
// Pecahan lib/dates.ts biar masing-masing dalam budget — logika parsing
// URL/report terpisah dari formatter murni.

import {
  formatRangeLabel,
  getMonthRange,
  utcDateFromKey,
} from "@/lib/calendar/dates";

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

/**
 * Resolve range laporan dari URL params.
 * Prioritas: from/to > fromMonth/toMonth > month > bulan berjalan (Jakarta).
 */
export function resolveReportRange(params: ReportRangeParams): ReportRange {
  const isValidDate = (v: string) =>
    RANGE_KEY_RE.test(v) && !Number.isNaN(utcDateFromKey(v).getTime());

  if (
    params.from &&
    params.to &&
    isValidDate(params.from) &&
    isValidDate(params.to)
  ) {
    const start = utcDateFromKey(params.from);
    // End exclusive dari hari "to" yang dipilih, jadi +1 hari.
    const endExclusive = new Date(utcDateFromKey(params.to).getTime() + 24 * 60 * 60 * 1000);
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
    const start = utcDateFromKey(`${params.fromMonth}-01`);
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

  const legacy =
    params.month && MONTH_KEY_RE.test(params.month) ? params.month : undefined;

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
