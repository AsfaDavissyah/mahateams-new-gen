# F7 — Pecah mega client component

> **Fase F7** · Prasyarat: [F6](./f06-ui-migration.md) · Memblokir: F9
> Budget: `*-client.tsx` ≤ 250 · `_components/*.tsx` ≤ 200 · Exit: nol file > 250 baris
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `05-server-and-client-components.md`, `02-guides/lazy-loading.md`.

**Kenapa:** 8 file > 700 baris, masing-masing mencampur tabel + filter + dialog + form dalam satu file.

| File | Baris | Pecah jadi |
|---|---|---|
| `roles/roles-client.tsx` | 1.295 | `role-table`, `user-form-dialog`, `pin-reset-dialog`, `archive-dialog` |
| `admin/requests/approvals-tabs-client.tsx` | 1.279 | `request-tabs`, `request-row`, `review-dialog` |
| `admin/admin-dashboard-client.tsx` | 1.122 | `quick-approve`, `studio-monitor`, `announcement-form` |
| `member/presensi/riwayat/riwayat-presensi-table-client.tsx` | 1.033 | `riwayat-table`, `riwayat-filters` |
| `member/page.tsx` | 1.015 | `checkin-card`, `wfh-card`, `qr-card-panel`, `monthly-summary` |
| `laporan-presensi/attendance-detail-dialog.tsx` | 928 | `detail-location`, `detail-timeline` |
| `super-admin/studios/studios-client.tsx` | 905 | `studio-table`, `studio-form-dialog`, **`leaflet-map-picker`** |
| `schedules/schedules-client.tsx` | 855 | `schedule-grid`, `schedule-bulk-actions` (termasuk `month-picker-dropdown` F6.14) |

---

## WIP Terabsorpsi

- `member/team/page.tsx` (+25) → `member/_components/mood-card.tsx` (badge WFH biru, fallback `"WFO"`)
- `wfh-form.tsx` `readOnly={loading}` dipertahankan (bukan `disabled` — teks tetap terbaca saat submit)
- `member/page.tsx` + `admin/page.tsx` `ToastNotificationListener` → pakai `lib/attendance-messages.ts` dari [F5](./f05-ui-foundation.md)
- `laporan-presensi/*` (4 file) pakai `shared/range-picker` hasil [F5](./f05-ui-foundation.md) F5.4 + F6.14. Pecah 928 baris `attendance-detail-dialog.tsx` setelah migrasi range-picker, biar gak nambah duplikasi lagi

---

## Ekstraksi Khusus

`LeafletMapPicker` (`studios-client.tsx:80`, ~120 baris, dipakai 2× di line 702 & 849) → `super-admin/studios/_components/leaflet-map-picker.tsx`.

**Domain-specific** — bukan `components/shared/`. Taruh di `_components/` segmen yang benar.

---

## Kerja Tambahan

Ganti 10 `useEffect` fetch di client component → props server / `useActionState`.

---

## Verifikasi

- Tiap file ≤ 250 baris (`npm run verify` menegakkan ini)
- Screenshot sebelum/sesudah per halaman
- Nol lint warning baru
- Halaman tersentuh ditandai di [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md)
