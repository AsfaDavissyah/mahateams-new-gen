# F6 — Migrasi ke komponen shared

> **Fase F6** · Prasyarat: [F5](./f05-ui-foundation.md) · Memblokir: F7
> Budget: `*-client.tsx` ≤ 250 · Exit: `verify` hijau tiap commit
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

F5 sudah menghasilkan 22 komponen + 3 lib. Fase ini **mengganti** pemakaian lama.

Aturan: **satu halaman per commit** — biar bisa di-revert per halaman, bukan per fase.

---

## Urutan Langkah

Dari risiko terendah ke tertinggi.

| # | Aksi | Ganti | Risiko |
|---|---|---|---|
| 6.1 | `attendance-status-badge` | 10 label map | **teks berubah** ✅ disetujui |
| 6.2 | `request-status-badge` + `role-badge` | 11 | rendah |
| 6.3 | `search-input` | 12 | nol (markup identik) |
| 6.4 | `empty-state` | 13 | markup berubah |
| 6.5 | `loading-spinner` | 57 | nol |
| 6.6 | `form-field` + `submit-button` | dialog | rendah |
| 6.7 | `stat-card` | 9 metric | rendah |
| 6.8 | `table-card` | 16 tabel | sedang |
| 6.9 | `form-dialog` | 24 `DialogContent` | sedang |
| 6.10 | `section-card` | 28 | sedang |
| 6.11 | `info-banner` | 5 | **teks/ikon bisa berubah** → manual test |
| 6.12 | `form-card` | 3 | rendah |
| 6.13 | `page-header` | 20 | rendah |
| 6.14 | `filter-bar` + `month-picker` + `range-picker` | 13 | rendah |
| 6.15 | `formatDate` → `lib/dates.ts` | 4 | rendah |
| 6.16 | `calendar/page.tsx` buang 3 helper duplikat lib | 3 | rendah |
| 6.17 | `data-table` shell | 19 | **sedang-tinggi** |

`stat-card` naik ke 6.7 karena risikonya paling rendah dan hasilnya langsung kelihatan (dashboard admin + super admin).

---

## Catatan per Langkah

### 6.1 — Label berubah

Ini **perubahan teks di layar**, bukan refactor murni. Sudah disetujui: `Sick Leave` / `Annual Leave` / seragam warna.

Temuan yang ikut dikoreksi: `LEAVE` di kode = cuti tahunan (mengurangi `annualLeaveBalance`). Jadi **"Replacement Leave"** (`member/page.tsx:84`) dan **"Replacement Day"** (`admin-dashboard-client.tsx:176`) **salah konsep** — replacement day itu `extraWorkday`, entitas lain.

### 6.15 — `formatDate` divergen

4 definisi lokal dengan isi berbeda:

| File | Timezone | Weekday |
|---|---|---|
| `member/page.tsx:103` | `Asia/Jakarta` | tidak |
| `member/requests/page.tsx:64` | `UTC` | tidak |
| `member/corrections/page.tsx:75` | `UTC` | tidak |
| `member/schedules/page.tsx:21` | — | ya |

Untuk `@db.Date`, `UTC` yang benar. Yang `Asia/Jakarta` tidak salah hari ini (midnight UTC = 07:00 Jakarta, tanggal sama), tapi satu refactor ke timestamp penuh bakal geser sehari.

### 6.16 — `calendar/page.tsx` duplikasi lib

File ini meng-import `@/lib/calendar` tapi lalu mendefinisikan ulang:

```
dateOnly()          ← sudah ada di lib/calendar.ts:4
parseMonthKey()     ← sudah ada di lib/calendar.ts:20
formatMonthLabel()  ← sudah ada di lib/calendar.ts:64
getMonthKey()       ← duplikat getCurrentMonthKey()
```

Ironisnya `member/page.tsx` sudah pakai `import { parseMonthKey } from "@/lib/calendar"`. Satu halaman pakai versi lib, halaman lain punya salinan sendiri.

### 6.14 (pasca-`04ba307`) — `range-picker` migrasi

`ui/date-range-picker` dipake 4 file di `laporan-presensi/*` (filter-client, tabs-client, detail-client, attendance-detail-dialog) + `ui/month-picker-dropdown` dipake `schedules-client.tsx`.

Langkah:
1. Ganti 4 pemakaian `ui/date-range-picker` → `shared/range-picker` (F5.4)
2. `ui/month-picker-dropdown` (untracked, 124 baris) → `git add` + commit di fase ini
3. `ui/date-range-picker` gak dihapus — masih jadi building block buat `shared/range-picker`

`month-picker-dropdown` gak perlu migrasi, tinggal masuk repo.

---

## Verifikasi

Tiap commit:
- `npm run verify` hijau
- Halaman yang disentuh masuk [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md) dan ditandai `[x]` / `[!]`

Batas fase: **nol perubahan selain teks/warna badge dan konsistensi markup.** Kalau ada perilaku berubah, itu bug F6, bukan fitur.
