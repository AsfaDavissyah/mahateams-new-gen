// Validator hand-rolled untuk server action (keputusan terkunci #7: tanpa zod).
// Return pesan error string, atau null kalau valid. Throw tidak dipakai —
// pemanggil yang memutuskan redirect / field error.

/** String wajib terisi, dengan batas panjang opsional. */
export function requiredString(
  value: unknown,
  { min = 1, max = 255, label = "Field" }: { min?: number; max?: number; label?: string } = {}
): string | null {
  if (typeof value !== "string") return `${label} tidak valid.`;
  const trimmed = value.trim();
  if (trimmed.length < min) return min === 1 ? `${label} wajib diisi.` : `${label} minimal ${min} karakter.`;
  if (trimmed.length > max) return `${label} maksimal ${max} karakter.`;
  return null;
}

/** String opsional: null/undefined/"" → null, kalau ada divalidasi panjangnya. */
export function optionalString(
  value: unknown,
  { max = 2000, label = "Field" }: { max?: number; label?: string } = {}
): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return `${label} tidak valid.`;
  if (value.trim().length > max) return `${label} maksimal ${max} karakter.`;
  return null;
}

/** Nilai harus salah satu dari kumpulan yang diizinkan. */
export function enumOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  _label = "Nilai"
): T | null {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    return null;
  }
  return value as T;
}

/** Validasi string tanggal `YYYY-MM-DD` → Date UTC, atau null kalau invalid. */
export function dateString(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

/** Data URL (lampiran base64) dengan batas ukuran decoded bytes. */
export function maxBytes(dataUrl: string, limitBytes: number): boolean {
  const commaIndex = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || commaIndex === -1) return false;
  const base64 = dataUrl.slice(commaIndex + 1);
  // 4 karakter base64 = 3 bytes, padding `=` tidak dihitung.
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return (base64.length * 3) / 4 - padding <= limitBytes;
}
