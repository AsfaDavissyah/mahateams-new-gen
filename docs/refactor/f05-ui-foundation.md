# F5 — Fondasi UI reusable (bangun, belum dipakai)

> **Fase F5** · Prasyarat: [F2](./f02-route-groups.md) · Memblokir: F6, F8
> Budget: `components/shared/**` ≤ 120 · `lib/labels.ts` ≤ 150 · `lib/dates.ts` ≤ 60 · `lib/attendance-messages.ts` ≤ 80
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `05-server-and-client-components.md`. Config: `components.json` (style `base-nova`).

32 primitif shadcn sudah tersedia (`skeleton`, `field`, `combobox` ada).

**Kenapa:** 10 `statusLabel` map **divergen**, 12 search input identik, 70 `<Card>`, 141 `CardDescription`, 57 ad-hoc spinner.

Kalau memecah file 1.295 baris ([F7](./f07-split-client.md)) sebelum fase ini, duplikasi cuma pindah tempat — satu file besar jadi enam file sedang yang tetap duplikatif.

### Catatan pasca-`04ba307`

Commit `04ba307` (date-range picker) nambah `components/ui/date-range-picker.tsx` (175) + `lib/attendance-report.ts` naik 100 → 253 baris. `month-picker-dropdown.tsx` (124, untracked) udah dipake `schedules-client.tsx`.

Jadi F5 sekarang:
1. Bikin `components/shared/range-picker` (budget ≤ 120) — abstraksi tipis di atas `ui/date-range-picker` (props: `from, to, onChange, quickRanges?, label?`).
2. Migrasi `ui/attendance-report.ts` yang over-budget: pindahkan `getMonthRange`, `resolveReportRange`, `formatRangeLabel`, `formatMonthLabel` → `lib/dates.ts` (bukan di `lib/calendar.ts` — `calendar` = helper UI; `dates` = pure logic, sesuai budget).
3. `ui/date-range-picker` + `ui/month-picker-dropdown` gak diubah, cuma **dipakai** sebagai building block (aturan "jangan disentuh" tetap berlaku; kalau perlu ubah, buat wrapper di `shared/`).

---

## Aturan Desain Komponen

Komponen shared **tidak boleh tahu domain**. `AttendanceStatusBadge` menerima `status` string; label & warna datang dari `lib/labels.ts`. Jadi kalau label berubah, satu file yang disentuh.

Yang diabstraksi hanya **komposisi** (`shadow-none` + `p-0` + header layout), **bukan** mengganti primitif shadcn. Komponen `components/shared/` dan file yang disentuh F6–F7 wajib patuh aturan `shadcn` (`base-nova` `render` prop, token semantik `text-muted-foreground`/`text-destructive`, `data-icon` di `Button`, `flex gap-*`, `next/link` di `StatCard`), tanpa restyling visual halaman lain.

---

## F5.1 `src/lib/labels.ts` (≤ 150)

```ts
ATTENDANCE_STATUS_LABEL / STYLE    // 11 status
REQUEST_TYPE_LABEL / STYLE
REQUEST_STATUS_LABEL / STYLE       // PENDING/APPROVED/REJECTED
ROLE_LABEL / STYLE                 // merge dari lib/roles.ts
WORK_MODE_LABEL / STYLE            // WFO/WFH
```

### Label final (disetujui)

| Status | Sebelum (varian) | Sesudah |
|---|---|---|
| `SICK` | Sick / Sick Leave / Official Sick Leave | **Sick Leave** |
| `LEAVE` | Annual Leave / On Leave / Replacement Leave / Replacement Day | **Annual Leave** |
| `PERMISSION` | Permission / Personal Permission | **Permission** |
| `DISPENSATION` | Dispensation / Official Dispensation | **Dispensation** |

Warna: `LEAVE`=sky · `SICK`=violet · `ALPHA`=rose · `LATE`=orange · `WFH`=blue.

## F5.2 `src/lib/dates.ts` (≤ 60)

Satu implementasi `formatDate`, `formatDateShort`, `formatDateTime`, `formatTime`. Timezone **eksplisit per fungsi**.

Semua field tanggal Prisma `@db.Date` (`attendanceDate`, `Request.startDate/endDate`, `Placement.startDate`, `CalendarEvent.startDate`) → `UTC` yang benar.

Pasca-`04ba307`: tambah migrasi dari `lib/attendance-report.ts` —
- `getMonthRange(month)` → pindah
- `resolveReportRange(params)` → pindah
- `formatRangeLabel(start, endExclusive)` → pindah
- `formatMonthLabel(month)` → pindah

Hasil: `lib/attendance-report.ts` turun ke ±90 baris (label + color + summary + normalizeReportMonth + ATTENDANCE_STATUS_*). Budget 150 aman. `ReportRange` type tetap di `dates.ts`, export balik ke `attendance-report.ts` biar import lama gak break.

## F5.3 `src/lib/attendance-messages.ts` (≤ 80)

Ekstrak `successMessages`/`errorMessages` yang **identik** di `member/page.tsx` + `admin/page.tsx` (11 baris × 2, dari WIP).

## F5.4 `src/components/shared/` — 22 komponen

| Grup | Komponen | Props inti | Ganti | Budget |
|---|---|---|---|---|
| **card/** | `stat-card` | `label, value, icon, tone, href?, hint?` | 9 | 80 |
| | `section-card` | `title, description?, icon?, action?, flush?` | 28 | 100 |
| | `table-card` | `title?, description?, action?, children` | 16 | 70 |
| | `info-banner` | `tone, title, description?, icon?, action?` | 5 | 90 |
| | `form-card` | `title, description?, children` | 3 | 60 |
| **status/** | `attendance-status-badge` | `status, size?, withDot?` | 10 | 60 |
| | `request-status-badge` | `status` | 6 | 60 |
| | `role-badge` | `role` | 5 | 50 |
| | `work-mode-badge` | `mode, fallback?` | 4 | 50 |
| **feedback/** | `empty-state` | `icon?, title, description?, action?` | 13 | 60 |
| | `loading-spinner` | `size?, label?` | 57 | 40 |
| | `error-state` | `message, retry?` | F8 | 60 |
| | `page-skeleton` | `rows?, variant?` | F8 | 80 |
| **filters/** | `search-input` | `value, onChange, placeholder, className?` | 12 | 60 |
| | `filter-bar` | `children, onReset?` | 8 | 70 |
| | `month-picker` | `value, onChange` | 5 | 70 |
| | `range-picker` | `from, to, onChange, quickRanges?, label?` | 13 (laporan-presensi, detail) | 120 |
| **form/** | `form-field` | `label, error?, required?, hint?, children` | semua dialog | 70 |
| | `form-dialog` | `open, onOpenChange, title, description?, footer?` | 24 | 100 |
| | `submit-button` | `pending, children` | semua form | 40 |
| **layout/** | `page-header` | `title, description?, actions?` | 20 | 60 |
| **data-table/** | `data-table` | generic `<T>`, `columns, data, empty` | 19 | 150 |
| | `data-table-empty` | internal | — | 40 |

### Batasan yang sengaja dipasang

**`section-card` maks 5 prop.** Kalau butuh lebih → pakai `Card`/`CardHeader` mentah. Kalau props sampai 8+, dia berhenti jadi abstraksi dan mulai jadi konfigurasi.

**`table-card` & `form-card`** = thin wrapper di atas `section-card` + `flush`. Bukan komponen dari nol. Jadi 3 inti + 2 varian.

**`data-table` sengaja TIDAK generik penuh.** 16 tabel punya kolom beda total (presensi 11, audit log 6, payslip 8). Yang dibuat hanya shell + empty state + loading row; kolom tetap didefinisikan di halaman masing-masing. Tabel generik dengan sorting/paging/filter akan lebih panjang daripada tulis manual.

---

## F5.5 Slim props dashboard (rule `server-serialization`, `server-dedup-props`)

**Konteks bandwidth:** spike Fast Data Transfer Vercel (2,1 GB Agu → 4,9 GB Okt → 10 GB Nov 2026) dengan user DB tetap dan tanpa perubahan kode (gap commit 29 Agu – 1 Des). Penurunan FDT per-page-view terbesar yang bisa dilakukan tanpa caching = kirim props lebih sedikit ke client component.

- `admin/page.tsx` → `AdminDashboardClient`: jangan kirim `data` utuh + `currentUser` utuh. Pick field yang benar-benar dipakai (nama/role buat greeting, tanpa `birthDate` dsb. — `isBirthday` sudah dihitung di server).
- `member/page.tsx`: pola sama — `data` bulanan + schedules dikirim utuh; map ke bentuk yang dikonsumsi di sisi server dulu.
- Jangan duplikat serialization: kalau dua client component di satu page butuh subset yang sama, kirim satu prop, bukan dua versi.

Terapkan **saat F6 memigrasi** halaman-halaman ini ke komponen shared — bukan di F5 (F5 tidak menyentuh halaman existing). Ukur RSC payload `/admin` & `/member` sebelum/sesudah migrasi (Network tab).

---

## Verifikasi

```
npm run verify   → hijau
```

**Nol perubahan perilaku.** Komponen jadi tapi belum dipakai di mana pun. Kalau app berubah di fase ini, ada yang salah.
