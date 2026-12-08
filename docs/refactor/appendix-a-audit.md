# Lampiran A — Bukti Audit

> Bagian dari [Rencana Refactor](./README.md). Semua angka di dokumen ini **diukur langsung dari kode**, bukan dari PRD atau asumsi.

---

## Build & Typecheck

```
npx next build
  → GAGAL: 26 error tsc, semua dari file Playwright

npx tsc --noEmit
  → 26 error
    playwright.config.ts           1
    tests/*.spec.ts               25
    tests/unit/**                  0  ← bersih
    src/**                         0  ← bersih
```

## Lint

```
npx eslint src
  → 42 masalah (13 error, 29 warning)
```

| Rule | Jumlah |
|---|---|
| `@typescript-eslint/no-unused-vars` | 28 |
| `@typescript-eslint/no-explicit-any` | 5 |
| `react-hooks/set-state-in-effect` | 3 |
| `react-hooks/immutability` | 3 |
| `react/no-unescaped-entities` | 1 |
| `react-hooks/preserve-manual-memoization` | 1 |
| `react-hooks/exhaustive-deps` | 1 |

## Skala Kode

```
find src -name "*.ts" -o -name "*.tsx" | wc -l        → 217 file
find src -path src/generated -prune -o ... | wc -l    → 42.621 baris
```

File terbesar (non-generated):

| Baris | File |
|---|---|
| 1.295 | `app/roles/roles-client.tsx` |
| 1.279 | `app/admin/requests/approvals-tabs-client.tsx` |
| 1.122 | `app/admin/admin-dashboard-client.tsx` |
| 1.033 | `app/member/presensi/riwayat/riwayat-presensi-table-client.tsx` |
| 1.015 | `app/member/page.tsx` |
| 927 | `app/laporan-presensi/attendance-detail-dialog.tsx` |
| 905 | `app/super-admin/studios/studios-client.tsx` |
| 855 | `app/schedules/schedules-client.tsx` |
| 751 | `app/laporan-presensi/detail/detail-client.tsx` |
| 722 | `app/super-admin/page.tsx` |

## Arsitektur

```
grep -rn "prisma\." src/app --include="page.tsx"     → 115
grep -rn "revalidatePath" src/app                    → 151
grep -rln '"use server"' src/app                     → 27 file
grep -rh "^export async function" <action files>     → 77 action
grep -rln '"use client"' src/app src/components      → 90 file
grep -rln "DashboardShell" src/app                   → 26 file
find src/app -name "error.tsx" -o -name "loading.tsx" -o -name "not-found.tsx"  → 0
find src/app -name "layout.tsx"                      → 1 (root saja)
```

## Duplikasi UI

```
grep -rho "<Card\b" src/app src/components       → 70
grep -rho "CardDescription"                     → 141
grep -rn "shadow-none"                          → 97
grep -rn 'CardContent className="p-0"'          → 16
grep -rn "animate-spin"                         → 57
grep -rn "placeholder=\"Search"                 → 12 file
grep -rn "No .* found"                          → 13 file
```

### Bukti Divergensi Label

```
SICK  → "Sick"                (riwayat, presensi/page)
      → "Sick Leave"          (laporan-wfh, member/page)
      → "Official Sick Leave" (requests/page)

LEAVE → "Annual Leave"        (requests, riwayat, presensi, corrections, approvals)
      → "On Leave"            (laporan-wfh)
      → "Replacement Leave"   (member/page)        ← salah konsep
      → "Replacement Day"     (admin-dashboard)    ← salah konsep
```

`LEAVE` di kode = cuti tahunan (mengurangi `annualLeaveBalance`). "Replacement" itu `extraWorkday`, entitas lain.

### Bukti Helper Terduplikasi

`calendar/page.tsx` meng-import `@/lib/calendar` tapi mendefinisikan ulang:

```
dateOnly()          ← sudah ada di lib/calendar.ts:4
parseMonthKey()     ← sudah ada di lib/calendar.ts:20
formatMonthLabel()  ← sudah ada di lib/calendar.ts:64
getMonthKey()       ← duplikat getCurrentMonthKey()
daysInMonth()       ← tidak ada di lib
firstDayOfMonth()   ← tumpang tindih getCalendarDays()
prevMonthKey()      ← tidak ada di lib
nextMonthKey()      ← tidak ada di lib
```

`formatDate` didefinisikan 4×:

| File | Timezone | Weekday |
|---|---|---|
| `member/page.tsx:103` | `Asia/Jakarta` | tidak |
| `member/requests/page.tsx:64` | `UTC` | tidak |
| `member/corrections/page.tsx:75` | `UTC` | tidak |
| `member/schedules/page.tsx:21` | — | ya |

`getMonthRange` juga dobel: `member/schedules/page.tsx:12` (nol argumen) vs `lib/attendance-report.ts:71` (`month: string`).

## Bukti Dead Code

```
geofence-settings-client.tsx   → 0 import di luar dirinya sendiri
updateStudioGeofenceAction     → hanya dipanggil geofence-settings-client.tsx:108
updateMaxCorrectionDaysAction  → 0 call site
```

Ketiganya mati. Geofence yang aktif diatur di `/super-admin/studios`.

## Komponen di Dalam File Lain

```
grep -rnE "^(export )?(default )?(async )?function [A-Z]" src/app
  → hanya 1 file punya >1 komponen: studios-client.tsx
     LeafletMapPicker (line 80, ~120 baris, dipakai 2× di line 702 & 849)
```

Selain itu bersih: nol nested component, nol closure render helper, nol JSX disimpan ke variabel. Struktur komponen project ini **lebih sehat** dari rata-rata.

## Helper di page.tsx

```
calendar/page.tsx                    8 helper
member/schedules/page.tsx            2
member/page.tsx                      2 (termasuk getMemberDashboardData)
laporan-presensi/detail/page.tsx     2
super-admin/page.tsx                 1 (getSuperAdminDashboardData)
roles/page.tsx                       1 (getRoleData)
admin/page.tsx                       1 (getAdminDashboardData)
+ 7 file lain                        1 masing-masing
```

## WIP yang Belum Commit (saat audit)

7 file dimodifikasi, semua terabsorpsi ke fase:

| File | Perubahan | Fase |
|---|---|---|
| `next.config.ts` | +`allowedOrigins` | F1 |
| `member/presensi/actions.ts` | +84 (dashboardPath + claim ALPHA) | F3, F4 |
| `member/page.tsx` | +15 (ToastNotificationListener) | F5, F7 |
| `admin/page.tsx` | +15 (idem) | F5, F7 |
| `member/team/page.tsx` | +25 (badge WFH) | F7 |
| `member/presensi/wfh-form.tsx` | 8 (`readOnly`) | F7 |
| `member/mood/page.tsx` | 6 (redirect role-aware) | F2 |

## Audit Bandwidth & React Best Practices (des 2026)

Diagnosis spike **Fast Data Transfer** Vercel: 2,1 GB (Agu) → 4,9 GB (Okt) → 10 GB (Nov), dengan user DB tetap dan **tanpa perubahan kode** (gap commit 29 Agu – 1 Des).

Diagnosis pakai skill `vercel-react-best-practices` (70 rules, Vercel Engineering) + hipotesis bot. Foto/blob QR **tersingkir** sebagai tersangka: `AttendanceRecord` hanya menyimpan koordinat GPS, `html5-qrcode` decode di client (frame tidak dikirim ke server), tidak ada storage/blob sama sekali di project.

### Kepatuhan (sudah benar)

| Rule | Bukti |
|---|---|
| `async-parallel` | `Promise.all` di hampir semua dashboard page (admin, member, calendar, roles, requests) |
| `bundle-barrel-imports` | nol barrel file, import per-component langsung |
| `server-serialization` (sebagian) | DAL select eksplisit via `satisfies Prisma.XSelect` |
| `server-no-shared-module-state` | satu-satunya module `let` = `email.ts` transporter singleton (lazy init, bukan request data — aman) |
| `rerender-no-inline-components` | nol nested component (kecuali 1 leaf di `studios-client.tsx`) |

### Pelanggaran / temuan

| Temuan | Rule | Bukti | Fase |
|---|---|---|---|
| nol `robots.txt` | (infra) | `ls public/robots.txt` kosong; bot tidak men-cache → tiap visit = full asset fetch | F11 §5 |
| nol `<Suspense>` | `async-suspense-boundaries` | `grep -rn Suspense src/app` → 0 | F8 §3 |
| Props dashboard bloat | `server-serialization` | `AdminDashboardClient` terima `data` utuh + `currentUser` utuh | F5.5, F4 §8 |
| Polling notif 30s | `client-swr-dedup` | `notification-bell-client.tsx:37` — ±1.500 req/user/hari | F11 §6 |
| QR card font 168 KB/response | `server-hoist-static-io` | `lib/fonts/geist-base64.ts` (168.044 byte) di-embed per response | F11 §7 |
| nol `React.cache()` | `server-cache-react` | `getCurrentUser()` dipanggil berulang lintas layout + page; wajib dibungkus `React.cache()` | `refactor/f01-f04-nextjs-dal` |
| Sequential awaits sisa | `async-parallel` | `login/page.tsx:61+` (3 query berurutan); `piket/page.tsx` punya dependency beneran, biarkan | F4 §9 |

### Hipotesis penyebab spike (belum terbukti — wajib verifikasi dulu)

1. **Bot/crawler** (paling cocok pola spike mendadak Nov): tidak ada robots.txt, bot tidak men-cache, request flood kecil pun ter-meter (FDT termasuk headers + full URL). **Verifikasi:** Vercel Observability group by path — rasio `/login` vs `/member`.
2. **Payload dashboard × frekuensi** (penggali, bukan pemicu): payload per page view konstan; naik hanya kalau request naik.
3. Deploy/perubahan sisi Vercel di sekitar tanggal spike: **verifikasi** via tab Deployments.
4. Aktivitas organik per-user: dianggap tidak berubah (kandidat 1 ditolak Ouronii — libur/semester dihitung hari kerja sama).

**Aturan:** slim props (`F5.5`) diterapkan langsung saat F6–F7 menyentuh `admin/page.tsx` dan `member/page.tsx` (tetap ukur payload RSC sebelum/sesudah). Optimasi lanjutan di F11 tetap diverifikasi via Observability dulu. `robots.txt` (F11 §5) murah dan wajib terlepas dari hasil verifikasi.
