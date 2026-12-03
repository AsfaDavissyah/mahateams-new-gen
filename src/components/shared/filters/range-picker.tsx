"use client";

import { DateRangePicker } from "@/components/ui/date-range-picker";

/**
 * Wrapper tipis range picker (F5.4). Nilai string "YYYY-MM-DD".
 * Building block aslinya ui/date-range-picker — tidak diubah, hanya
 * dibungkus props minimal.
 */
export function RangePicker({
  from,
  to,
  onChange,
  align = "start",
}: {
  /** "YYYY-MM-DD" */
  from: string | undefined;
  /** "YYYY-MM-DD" */
  to: string | undefined;
  onChange: (range: { from: string | undefined; to: string | undefined }) => void;
  align?: "start" | "end" | "center";
}) {
  return (
    <DateRangePicker
      value={{ from: from ?? "", to: to ?? "" }}
      onChange={(value) => onChange({ from: value.from, to: value.to })}
      align={align}
    />
  );
}
