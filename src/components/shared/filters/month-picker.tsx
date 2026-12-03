"use client";

import { MonthPickerDropdown } from "@/components/ui/month-picker-dropdown";

/**
 * Wrapper tipis month picker (F5.4). Nilai "YYYY-MM".
 * Building block aslinya di ui/month-picker-dropdown — tidak diubah.
 */
export function MonthPicker({
  value,
  onChange,
  disabled,
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <MonthPickerDropdown id={id} value={value} onChange={onChange} disabled={disabled} />
  );
}
