# F3 — Data Access Layer

> **Fase F3** · Prasyarat: [F2](./f02-route-groups.md) · Memblokir: F4, F10
> Budget: `data/**` ≤ 200/file · Exit: `prisma.*` di `page.tsx` = 0
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `02-guides/data-security.md` § Data Access Layer, § Passing data from server to client.

**Kenapa:** **115** panggilan `prisma.*` inline di `page.tsx`, plus 2 di components. Otorisasi dan shape data tersebar — gampang bocor field yang tidak seharusnya sampai ke client.

Docs: *"A Data Access Layer should: only run on the server, perform authorization checks, return safe minimal Data Transfer Objects."*

---

## Kerja

### Struktur

`src/data/` — 12 file, semua `import "server-only"`:

| File | Isi |
|---|---|
| `users.ts` | user list, DTO minimal |
| `attendance.ts` | record harian, riwayat, **`claimAlphaAsWfhCheckIn`**, query per `ReportRange` (dari F5.2) |
| `requests.ts` | list, detail, overlap check |
| `corrections.ts` | list, detail |
| `schedules.ts` | personal schedule, weekly rules |
| `studios.ts` | studio + policy + geofence |
| `payslips.ts` | list, detail |
| `pickets.ts` | jadwal piket |
| `notifications.ts` | list, unread count |
| `signals.ts` | daily signals, birthday, event |
| `settings.ts` | SystemSetting, help rules |
| `calendar.ts` | calendar events |

### Fungsi yang Dipindah dari page.tsx

```
getMemberDashboardData()      member/page.tsx:112
getAdminDashboardData()       admin/page.tsx:43
getSuperAdminDashboardData()  super-admin/page.tsx:88
getRoleData()                 roles/page.tsx:10
```

Ini penyebab utama `member/page.tsx` jadi 1.015 baris dan `super-admin/page.tsx` 722 baris.

### `claimAlphaAsWfhCheckIn(userId, { wfhPlan })` — perilaku final

Dari WIP yang belum di-commit di `member/presensi/actions.ts`. **Ini logika bisnis baru, bukan refactor** — perlakukan sebagai *behavior to preserve*.

```
1. record ALPHA ada  → update: status=WFH, checkInAt, wfhPlan,
                       absenceBalanceApplied=false
2. absenceBalanceApplied sebelumnya true → workDayBalance += 1
3. tidak ada record → create baru
```

Wajib ditest di [F10](./f10-testing.md). Tanpa test, refund `+1` gampang rusak diam-diam saat split file di [F4](./f04-server-actions.md).

### Aturan DAL

- `import "server-only"` di setiap file
- cek auth **di dalam** fungsi, bukan mengandalkan pemanggil
- `select` eksplisit, balikin DTO — bukan model Prisma
- `getCurrentUser` dibungkus `cache()` dari `react` (satu request = satu query)
- Pasca-`04ba307`: fungsi yang terima `ReportRange` (dari F5.2) wajib pakai tipe `ReportRange` langsung — jangan bikin `fromMonth`/`month` param terpisah di tiap function

---

## Migrasi

1 PR per domain. Urutan: `attendance` → `requests` → `schedules` → `users` → sisanya.

Jangan migrasi semua domain sekaligus — kalau gagal, tidak ketahuan mana yang rusak.

---

## Verifikasi

```
grep -rn "prisma\." src/app --include="page.tsx"   → 0
npm run verify                                     → hijau
```

Pengecualian: `src/app/api/cron/**` masih boleh akses Prisma langsung.

Plus smoke manual per domain yang dimigrasi.
