# Project Context

Dokumen ini adalah ringkasan konteks agar coding agent (Codex, [CC], OpenCode, dll) di laptop lain bisa langsung memahami project tanpa history chat.

> **Penting:** dokumen ini ditulis ulang berdasarkan **kode asli**, bukan PRD. Beberapa aturan di PRD/dokumen lama sudah tidak sesuai implementasi. Kalau ada perbedaan, kode adalah sumber kebenaran.

## Tujuan Project

MahaTeams New Gen (nama aplikasi: **Kolega**) adalah aplikasi presensi web untuk Mahative Studio dan Kipa. Generasi baru dari website presensi lama Mahative.

Fokus:

- presensi WFO (QR + geofence) dan WFH (rencana kerja + laporan)
- role Super Admin, Admin, Member
- status member Team dan Intern
- default studio dan placement lintas studio Mahative/Kipa
- dashboard presensi per role
- kalender kerja, hari libur, hari pengganti
- izin, sakit, cuti, disponsasi, alpha, terlambat
- saldo hari kerja (workday balance) dan cuti tahunan
- slip gaji, pengumuman, mood harian, jadwal piket, notifikasi
- PostgreSQL online (Neon) agar bisa dipakai dari banyak laptop
- deploy Vercel dengan cron job

## Stack

Versi aktual (dari `package.json`):

| Komponen | Versi / Catatan |
| --- | --- |
| Next.js | **16.2.9**, App Router |
| React | **19.2.4** |
| TypeScript | ^5, `strict: true` |
| Tailwind CSS | **v4** (CSS-first, `@theme inline`, tanpa `tailwind.config.js`) |
| shadcn/ui | style `base-nova`, primitive **`@base-ui/react`** (bukan Radix) |
| Prisma | **7.8**, pakai driver adapter `@prisma/adapter-pg` |
| Prisma Client | di-generate ke **`src/generated/prisma`** (di-commit, bukan `node_modules`) |
| Auth | custom, **bukan NextAuth** — HMAC-SHA256 signed cookie + `scrypt` |
| Email | `nodemailer` |
| Chart | `recharts` |
| Export | `xlsx`, `qrcode`, `html5-qrcode` |
| Test | `vitest` (unit), `playwright` (E2E — lihat catatan) |

## Struktur Direktori

```txt
src/
  app/                 route + server action per fitur (_components/ & _actions/)
  components/          layout/, providers/, widgets/, shared/, ui/ (shadcn)
  data/                Data Access Layer server-only per entitas
  generated/prisma/    Prisma Client hasil generate (committed)
  hooks/               use-mobile
  lib/                 infra/, auth/, attendance/, calendar/, signals/, validation/
  proxy.ts             guard lapis pertama (Next.js 16 proxy)
prisma/
  schema.prisma        20 model
  seed.mjs             seed data preview
tests/                 spec Playwright E2E
tests/unit/            unit test vitest
scripts/               seed-scenarios.ts, recalculate-workday-balances.ts
docs/                  dokumen konteks, aturan domain, panduan testing
```

Catatan: `proxy.ts` ada di **`src/proxy.ts`**, bukan root project.

## Arsitektur Auth & Guard

Auth custom di `src/lib/auth/auth.ts`. Tidak ada NextAuth.

**Mekanisme sesi**

- Cookie `kolega_session` berisi `userId.expiresAt.signature`
- `signature` = HMAC-SHA256 dari `userId.expiresAt` dengan `AUTH_SECRET`
- Password: `scrypt` dengan salt acak, format `scrypt:<salt>:<hash>`
- Verifikasi pakai `timingSafeEqual`
- Remember Me: cookie 30 hari; tanpa remember me: 24 jam

**Tiga lapis proteksi**

1. **`src/proxy.ts`** — cek cookie ada, formatnya ≥3 bagian, dan `expiresAt` belum lewat. **Tidak memverifikasi signature.** Matcher mencakup semua prefix dashboard.
2. **`requireUser()` / `requireRole()` / `requireAnyRole()`** di `src/lib/auth/auth.ts` — verifikasi HMAC penuh dan query user dengan `accountStatus: ACTIVE`. Ini lapisan yang sesungguhnya menahan akses.
3. **Guard di dalam Server Action** — setiap action memanggil `requireAnyRole([...])` sendiri, plus validasi kepemilikan data.

Route yang **tidak** dimatch middleware (`/settings`, `/piket`, `/calendar`, `/notifications`, `/checkout`, `/payslip`) tetap aman karena page-nya memanggil `getCurrentUser()` dan redirect sendiri.

## Matriks Route dan Role

| Route | Guard |
| --- | --- |
| `/` | `requireUser()` → redirect ke dashboard sesuai role |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | publik (`/register` redirect ke `/login`) |
| `/member` | `requireRole("MEMBER")` |
| `/member/riwayat`, `/member/requests`, `/member/corrections`, `/member/schedules` | `requireAnyRole(["ADMIN", "MEMBER"])` |
| `/member/mood`, `/member/team`, `/member/payslips` | `requireUser()` |
| `/member/laporan-wfh` | `getCurrentUser()` + redirect `/login` |
| `/admin` | `requireRole("ADMIN")` |
| `/admin/requests` | `requireAnyRole(["SUPER_ADMIN", "ADMIN"])` (Approval Permission) |
| `/admin/corrections` | `requireAnyRole(["SUPER_ADMIN", "ADMIN"])` (Approval Correction) |
| `/super-admin`, `/super-admin/studios`, `/super-admin/placements`, `/super-admin/payslips`, `/super-admin/audit-logs`, `/super-admin/archived-accounts` | `requireRole("SUPER_ADMIN")` |
| `/roles`, `/schedules`, `/laporan-presensi`, `/laporan-presensi/detail` | `requireAnyRole(["SUPER_ADMIN", "ADMIN"])` |
| `/calendar` | `getCurrentUser()` + hanya SUPER_ADMIN/ADMIN, selain itu redirect `/member` |
| `/piket` | `getCurrentUser()` + redirect `/login` |
| `/checkout`, `/notifications` | `getCurrentUser()` + redirect `/login` |
| `/settings` | `requireUser()` |
| `/payslip/[id]` | `requireUser()` + validasi kepemilikan |

API route non-page:

- `src/app/api/auth/logout/route.ts`
- `src/app/member/qr-card/route.ts` — halaman QR card (HTML + render canvas untuk download PNG/JPEG) plus output `image/svg+xml`
- `src/app/api/cron/*` (4 cron, wajib `Bearer $CRON_SECRET`)

Server Action ada di `actions.ts` per folder fitur. Ini pola utama — bukan REST API.

## Database

Primary database: **Neon PostgreSQL**.

- `DATABASE_URL` — pooled connection (`-pooler`), dipakai aplikasi dan Vercel
- `DIRECT_URL` — direct connection, dipakai Prisma CLI (`prisma.config.ts`)

**20 model** di `prisma/schema.prisma`:

| Model | Fungsi |
| --- | --- |
| `Studio` | studio/tenant (Mahative, Kipa). Simpan koordinat, radius, weekStartDay, notificationEmail |
| `User` | akun + role, memberStatus, saldo cuti & workday, default studio, mood terkini |
| `InternProfile` | data magang: program (MAGANG/PKL), institusi, periode, mentor |
| `Placement` | penempatan user ke studio lain, dengan periode dan status |
| `QrCredential` | kartu QR personal (`qrUid` unik + `tokenHash`) |
| `AttendancePolicy` | jam masuk/pulang, grace, alpha cutoff, izin notice, per studio |
| `WeeklyWorkRule` | hari kerja per studio per `dayOfWeek`, termasuk `isOptional` |
| `CalendarEvent` | libur nasional, cuti bersama, off day, hari pengganti, event studio |
| `PersonalWorkSchedule` | jadwal WFO/WFH personal per tanggal |
| `AttendanceRecord` | satu record per user per hari (`@@unique([userId, attendanceDate])`) |
| `AttendanceCorrection` | pengajuan koreksi presensi + snapshot nilai sebelumnya |
| `Request` | izin/sakit/dispensasi/cuti/WFH/arsip/deaktivasi akun |
| `PicketSchedule` | jadwal piket per studio per tanggal |
| `Reminder` | template pengingat per studio |
| `Notification` | notifikasi in-app per user |
| `PasswordResetToken` | token reset password (hash + expiry) |
| `AuditLog` | audit trail aksi admin |
| `Payslip` | slip gaji per bulan/tahun, PDF disimpan sebagai base64 |
| `Announcement` | pengumuman, bisa per studio atau semua studio |
| `SystemSetting` | key-value setting global (mis. `max_correction_days`) |

**Catatan penting soal migrasi**

Folder `prisma/migrations` **tidak ada**, walaupun `prisma.config.ts` menunjuk ke sana. Artinya `npm run db:migrate` (`prisma migrate dev`) **tidak akan jalan**. Jalur yang benar untuk project ini:

```bash
npm run db:generate   # generate Prisma Client ke src/generated/prisma
npm run db:push       # sinkronkan schema ke Neon
npm run db:seed       # seed data preview
npm run db:studio     # Prisma Studio
```

Kalau schema berubah, cukup satu laptop menjalankan `db:push` ke Neon.

## Aturan Domain Presensi

Semua perhitungan waktu memakai **zona Asia/Jakarta** lewat `src/lib/attendance-time.ts` (`getJakartaDateKey`, `getJakartaMinutes`). Jangan pakai `getHours()` / `getDate()` mentah.

### WFO (`src/app/(auth)/login/_actions/qr-attend.ts` → `submitWfoAttendanceAction`)

Urutan validasi:

1. User harus punya `QrCredential` sendiri berstatus `ACTIVE`, dan `qrUid` harus cocok dengan `tokenHash` (mencegah titip absen)
2. Latitude/longitude wajib dikirim dari browser
3. Jarak Haversine vs `studio.latitude/longitude` harus ≤ `studio.radiusMeters`, kalau lewat → `error=outside-radius`
4. Tidak boleh WFO kalau hari itu dijadwalkan WFH, atau sudah check-in WFH
5. Tidak boleh WFO di hari libur / off day (kecuali optional workday atau hari pengganti)
6. Kalau ada record hari sebelumnya yang `checkInAt` ada tapi `checkOutAt` null → blokir (`error=missing-checkout`), user harus koreksi dulu
7. Kalau sudah lewat `alphaCutoffTime` dan belum ada record → langsung dibuat `ALPHA` + `workDayBalance -1`
8. Kalau belum check-in → `status` = `LATE` jika lewat `checkInTime + graceMinutes`, selain itu `ON_TIME`
9. Kalau sudah check-in dan belum check-out → itu check-out. Hanya boleh jika durasi kerja sudah memenuhi `checkOutTime - checkInTime` (lihat `src/lib/checkout-policy.ts`)

`AttendanceRecord` unik per user per hari, jadi check-in dan check-out meng-update record yang sama.

### WFH (`submitWfhAttendanceAction`)

- Hanya boleh kalau `PersonalWorkSchedule` hari itu `workMode = WFH`
- Check-in butuh `wfhPlan`; check-out butuh `wfhReport`
- Kalau user sudah tercatat `ALPHA` lalu check-in WFH, balance dikembalikan (+1) dan `absenceBalanceApplied` direset
- `locationValidationStatus = NOT_REQUIRED`

### Jurnal WFO (`saveWfoJournalAction`)

Menyimpan teks jurnal ke kolom `wfhReport` — **field yang sama dipakai WFH**. Ini overload yang disengaja; hati-hati kalau menambah logika baru.

### Alpha otomatis (`src/lib/attendance-alpha.ts`)

Cron `attendance-alpha` menjalankan `materializeDailyAlpha()`. Melewati studio bila:

- hari libur global (`NATIONAL_HOLIDAY` / `COMPANY_LEAVE` dengan `studioId: null`), atau
- ada calendar event off untuk studio itu, atau
- cutoff alpha belum lewat (kecuali memproses hari yang sudah lewat)

Kandidat user: `role` ADMIN/MEMBER, `accountStatus` ACTIVE, default studio atau placement aktif di studio itu, belum punya `AttendanceRecord` hari itu, dan tidak punya request APPROVED/PENDING yang mencakup tanggal itu.

Filter jadwal:

- hari wajib kerja → skip user yang jadwalnya WFH
- hari opsional → hanya user yang jadwalnya WFO

Hasil: record `ALPHA` + `absenceBalanceApplied: true` + `workDayBalance -1`.

### Saldo (`src/lib/workday-balance.ts`)

Dua saldo berbeda:

| Field | Arti |
| --- | --- |
| `workDayBalance` | utang/kredit hari kerja. Negatif = utang |
| `annualLeaveBalance` | sisa cuti tahunan (default 12, reset tiap tahun untuk TEAM) |

**Dampak pengajuan** (`getRequestBalanceImpact`):

| Tipe | Dampak |
| --- | --- |
| `SICK` dengan lampiran | 0 |
| `SICK` tanpa lampiran | `workDayBalance -1` ⚠️ |
| `PERMISSION` dengan lampiran | 0 |
| `PERMISSION` tanpa lampiran | `workDayBalance -1` |
| `LEAVE` (TEAM) | `annualLeaveBalance -1` |
| `LEAVE` (INTERN) | 0 |
| `DISPENSATION`, `WFH` | 0 |

> ⚠️ **Cabang `SICK` tanpa lampiran tidak bisa dicapai lewat form pengajuan baru.** `createRequestAction` mewajibkan lampiran untuk `SICK` dan `DISPENSATION` (`requests/actions.ts:190`), jadi semua pengajuan baru berdampak 0. Nilai −1 tetap hidup dan tercapai lewat `scripts/seed-scenarios.ts`, data legacy, dan perhitungan koreksi presensi. Detail di bagian **Known Issues**.

**Dampak koreksi** (`getCorrectionBalanceImpact`): membalik dampak status lama lalu menerapkan dampak status baru. `ALPHA` → `PRESENT` mengembalikan +1 workday; sebaliknya menagih −1. `LEAVE` → `PRESENT` mengembalikan cuti. Flag `extraWorkdayBalanceApplied` dikembalikan/dicabut sesuai perubahan.

Flag di `AttendanceRecord`: `absenceBalanceApplied`, `extraWorkdayBalanceApplied`. Di `Request`/`AttendanceCorrection`: `balanceWorkdayDelta`, `balanceAnnualLeaveDelta`, `balanceAppliedAt`.

### Hari kerja efektif (`src/lib/workday-calc.ts`)

Prioritas penentuan hari libur:

1. `REPLACEMENT_WORKDAY` → **dipaksa hari kerja**
2. `NATIONAL_HOLIDAY` / `COMPANY_LEAVE` / `REGULAR_OFF_DAY` → hari libur
3. `WeeklyWorkRule` studio (`isWorkday`, `isOptional`)

Fallback default: Minggu dan Senin libur.

`isExtraWorkday()` di `workday-balance.ts` memakai logika serupa untuk menentukan apakah kehadiran di hari libur layak dapat kredit +1.

## Aturan Pengajuan (kondisi aktual)

Lima tipe aktif: `PERMISSION`, `SICK`, `DISPENSATION`, `LEAVE`, `WFH`.

Validasi di `src/app/member/requests/actions.ts`:

| Aturan | Detail |
| --- | --- |
| `SICK` | **harus tanggal hari ini (H-0)**, tidak boleh tanggal lain. **Tidak ada cutoff jam.** |
| `PERMISSION`, `LEAVE` | minimal **H-1** (tanggal mulai ≥ besok) |
| tipe lain | tidak boleh tanggal lampau |
| `WFH` | ditolak untuk `memberStatus = INTERN` |
| `LEAVE` | ditolak untuk `memberStatus = INTERN`; saldo cuti harus cukup |
| lampiran | **wajib** untuk `SICK` dan `DISPENSATION`; opsional untuk tipe lain. Maks 2MB |
| penyimpanan lampiran | base64 data URL di kolom `attachmentUrl` (bukan object storage), agar kompatibel serverless |
| overlap | ditolak jika sudah ada pengajuan yang tumpang tindih |

> **Koreksi terhadap dokumen lama:** dokumen sebelumnya menyebut "Sakit maksimal diajukan 1 jam sebelum jam masuk (sebelum 07:00)". Aturan cutoff jam itu **tidak pernah diimplementasikan** di kode. Yang ada hanya syarat tanggal = hari ini. Dokumen lama juga menyebut "tidak ada lagi izin biasa, hanya Cuti dan Sakit" — padahal `PERMISSION` masih aktif dan bisa diajukan.

Koreksi presensi: batas **14 hari ke belakang** (default `DEFAULT_MAX_CORRECTION_DAYS = 14`, rentang **H-0 s/d H-14**).

Batas ini **bisa diubah SUPER_ADMIN** di `/settings` → section **Help Rules Popups** → field *Max Correction Window* (rentang 0–365 hari). Nilai dibaca `getMaxCorrectionDays()` dari `SystemSetting` key `max_correction_days`, dan ditulis lewat `updateHelpRulesAction` (`settings/actions.ts:343-349`).

## Matriks Approval

`src/app/admin/requests/actions.ts` dan `src/app/admin/corrections/actions.ts`:

- **Admin** hanya bisa mereview user yang studio aktifnya sama dengan `defaultStudioId` admin tersebut
- **Admin tidak bisa** mereview pengajuan milik ADMIN atau SUPER_ADMIN lain
- Pengajuan/koreksi milik **ADMIN** wajib direview **SUPER_ADMIN** (tampil sebagai "awaiting Super Admin" di `/admin/requests`)
- **SUPER_ADMIN** bisa mereview lintas studio

## Role Rules

- `SUPER_ADMIN` — owner studio. Akses global
- `ADMIN` — scope studio sendiri
- `MEMBER` — data sendiri

Status member: `TEAM`, `INTERN`. Intern punya `InternProfile` dengan periode magang, dan tidak bisa mengajukan WFH maupun Cuti.

Aturan di `src/lib/roles.ts`:

- `canManageTargetRole()` — hanya SUPER_ADMIN yang boleh mengelola akun, dan **tidak ada yang boleh mengelola akun SUPER_ADMIN**
- `canAssignRole()` — hanya SUPER_ADMIN yang boleh assign role, dan role SUPER_ADMIN tidak bisa di-assign

Registrasi mandiri publik **dinonaktifkan**. `/register` redirect ke `/login`. Semua akun dibuat Admin/Super Admin lewat `/roles`.

## Fitur Terimplementasi

Presensi & kehadiran:

- presensi WFO dengan kartu QR personal + geofence radius
- presensi WFH dengan rencana kerja dan laporan harian
- quick login + presensi via scan QR di `/login`, dilindungi **Security PIN 6-digit**
- **PIN default tidak bisa dipakai langsung**: user baru dibuat dengan `pinHash` = hash `000000` tapi `isPinSet: false` (`roles/actions.ts:167`). QR login menolak akun yang `!isPinSet` (`login/actions.ts:165,243`) dan meminta user set PIN sendiri di `/settings` dulu. Reset PIN oleh Admin (`roles/actions.ts:521`) juga mengembalikan `isPinSet` ke `false`
- rate limit PIN saat scan tanpa sesi: default **10 percobaan / 15 menit**, bisa diubah SUPER_ADMIN di `/settings` → Help Rules Popups
- PIN bisa diubah mandiri di `/settings` → Security PIN; Admin/Super Admin bisa reset ke `000000` di `/roles` (Admin hanya untuk studio sendiri dan tidak bisa reset akun SUPER_ADMIN)
- blokir check-in baru jika hari sebelumnya belum check-out
- auto alpha via cron, auto checkout via cron
- koreksi presensi 14 hari + approval
- laporan presensi tim (`/laporan-presensi`) dengan filter dan export xlsx
- riwayat presensi personal dengan dual view

Pengajuan & administrasi:

- izin, sakit, dispensasi, cuti, WFH (`/member/requests`)
- approval admin & super admin (`/admin/requests`)
- manajemen user/role/placement/default studio (`/roles`)
- manajemen studio termasuk `notificationEmail` (`/super-admin/studios`)
- placement lintas studio (`/super-admin/placements`)
- arsip & reaktivasi akun (`/super-admin/archived-accounts`)
- audit log (`/super-admin/audit-logs`)
- pengajuan arsip/deaktivasi akun yang wajib approval SUPER_ADMIN

Kalender & jadwal:

- kalender kerja studio: libur nasional, cuti bersama, off day, hari pengganti, event studio (`/calendar`)
- jadwal WFO/WFH personal dan tim (`/schedules`, `/member/schedules`)
- jadwal piket (`/piket`)

Lainnya:

- **slip gaji** (`/super-admin/payslips`, `/member/payslips`, `/payslip/[id]`) — PDF base64, ada halaman cetak
- **pengumuman** (`Announcement`) dengan target studio / semua studio, prioritas, jadwal publish & expiry, banner di dashboard
- **mood harian** (`/member/mood`) — 12 pilihan mood, dikirim setelah check-in, tampil di daily signals
- **daily signals** (`src/lib/daily-signals.ts`) — ulang tahun, ringkasan mood, event hari ini, intern yang mendekati akhir periode
- **notifikasi in-app** (`/notifications`) + bell di header
- **email notifikasi studio** — pengajuan & koreksi baru dikirim ke `Studio.notificationEmail`, fallback ke email Admin studio + Super Admin
- intern offboarding otomatis via cron
- reset password via email token
- background customizer + dark mode
- audit trail untuk aksi admin

## Pengaturan Sistem (`/settings`)

Satu halaman, section ditampilkan sesuai role (`src/app/settings/settings-toc-layout.tsx:14-42`):

| Section | Terlihat oleh | Isi |
| --- | --- | --- |
| My Profile & Account | semua | nama, email, username, birth date, telepon, alamat |
| Security PIN | semua | ubah PIN 6-digit |
| Daily Mood | ADMIN, MEMBER | mood harian + catatan |
| Studio Workday Rules | SUPER_ADMIN | `AttendancePolicy` (jam masuk/pulang, grace, alpha cutoff) + `WeeklyWorkRule` 7 hari |
| Help Rules Popups | SUPER_ADMIN | rich text aturan bantuan + 3 system limit |
| Appearance & Background | semua | tema + background customizer |

**3 system limit** di Help Rules Popups (`help-dialogs-settings-client.tsx:70-135`), disimpan lewat `updateHelpRulesAction`:

| Field | Key `SystemSetting` | Default | Range |
| --- | --- | --- | --- |
| Max Correction Window | `max_correction_days` | 14 | 0–365 |
| Max QR PIN Attempts | `qr_pin_max_attempts` | 10 | 3–20 |
| PIN Lockout Window | `qr_pin_window_minutes` | 15 | — |

**Geofence tidak diatur di `/settings`.** Latitude, longitude, dan `radiusMeters` diatur di `/super-admin/studios`.

## Cron Jobs

Didefinisikan di `vercel.json`. Semua endpoint wajib header `Authorization: Bearer $CRON_SECRET`.

| Path | Schedule (UTC) | Fungsi |
| --- | --- | --- |
| `/api/cron/reminders` | `0 0 * * *` | pengingat pagi/sore via email |
| `/api/cron/attendance-alpha` | `0 5 * * *` | tandai ALPHA bagi yang tidak absen setelah cutoff |
| `/api/cron/auto-checkout` | `30 10 * * *` | check-out otomatis record yang masih terbuka |
| `/api/cron/intern-offboarding` | `0 0 * * *` | peringatan H-3 dan H-0, lalu deaktivasi setelah grace period |

## Environment Variables

```env
DATABASE_URL="postgresql://USER:PASSWORD@EP-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require&channel_binding=require"
DIRECT_URL="postgresql://USER:PASSWORD@EP.REGION.aws.neon.tech/DBNAME?sslmode=require"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
AUTH_SECRET="random-secret-panjang"
CRON_SECRET="random-secret-lain"

# Extra origins untuk Server Actions (CSRF check), comma-separated.
# Wajib untuk akses via tunnel/LAN; kalau kosong, submit form diblok diam-diam.
ALLOWED_ORIGINS="localhost:3000,localhost:3001,*.vercel.app"

SMTP_HOST="smtp.example.com"
SMTP_PORT="587"
SMTP_USER="smtp-user"
SMTP_PASS="smtp-password"
SMTP_FROM="Mahateams <no-reply@mahateams.local>"
```

Kalau `SMTP_*` tidak diset, `sendEmail()` di `src/lib/email.ts` tidak mengirim apa pun dan hanya mengembalikan `{ success: true, mock: true }`.

## Setup di Laptop Baru

Laptop baru tidak perlu install PostgreSQL lokal. Database utama memakai Neon online.

```bash
git clone https://github.com/USERNAME/mahateams-new-gen.git
cd mahateams-new-gen
npm install
```

Buat `.env` dari `.env.example`, isi dengan Neon + SMTP + secret.

```bash
npm run dev
```

Di PowerShell Windows, jika `npm` diblokir execution policy, pakai `npm.cmd run dev`.

## Akun Preview

Dari `prisma/seed.mjs`. Domain email adalah **`@kolega.local`**, bukan `@mahateams.local`.

```txt
Super Admin (Mahative)
email: owner.mahative@kolega.local
password: owner123

Super Admin (Kipa)
email: owner.kipa@kolega.local
password: owner123

Admin (Mahative)
email: admin.mahative@kolega.local
password: admin123

Admin (Kipa)
email: admin.kipa@kolega.local
password: admin123

Member (INTERN, bukan TEAM)
email: member@kolega.local
password: member123
```

Catatan:

- ada **dua** akun SUPER_ADMIN (satu per studio), bukan satu
- akun `member@kolega.local` berstatus `INTERN`, jadi tidak bisa mengajukan WFH atau Cuti
- Super Admin dibuat manual/sistem, bukan dari registrasi publik
- jangan jalankan `db:seed` jika data sudah bukan preview

## Testing

**Unit test (vitest)** — `tests/unit/`, murni tanpa database:

```bash
npm test          # vitest run
npm run test:watch
```

Mencakup: `attendance-time`, `workday-calc`, `checkout-policy`, `workday-balance`, `roles`, `moods`.

Konfigurasi di `vitest.config.mts`. `include` dibatasi ke `tests/unit/**/*.test.ts` supaya tidak menyerap spec Playwright. `vitest.setup.ts` hanya menyuntik `DATABASE_URL` dummy agar import `src/lib/prisma.ts` tidak throw.

**E2E (Playwright)** — `tests/*.spec.ts`:

```bash
npx playwright test
```

Butuh dev server jalan dan data test dari `scripts/seed-scenarios.ts` (akun `test-*@kolega.local`). Lihat `docs/MANUAL_TESTING.md` untuk skenario manual.

> **Catatan:** `@playwright/test` belum ada di `package.json`, jadi `tsc --noEmit` akan melaporkan error `Cannot find module '@playwright/test'` pada `tests/*.spec.ts` dan `playwright.config.ts`. Ini kondisi pre-existing, bukan regresi.

## Inventory `src/lib`

| Modul | Isi |
| --- | --- |
| `annual-leave.ts` | reset cuti tahunan 12 hari untuk TEAM tiap ganti tahun |
| `attendance-alpha.ts` | `materializeDailyAlpha()` — pembuatan ALPHA massal |
| `attendance-report.ts` | agregasi status presensi untuk laporan |
| `attendance-time.ts` | util waktu Asia/Jakarta (date key, minutes, dayOfWeek) |
| `auth.ts` | hash password/PIN, sesi cookie, `requireUser`/`requireRole`/`requireAnyRole` |
| `calendar.ts`, `calendar-events.ts` | util tanggal & event kalender |
| `checkout-policy.ts` | `getCheckoutEligibility()`, format jam |
| `daily-signals.ts` | sinyal harian dashboard (ultah, mood, event, intern expiring) |
| `default-help-rules.ts` | HTML aturan bantuan default + `getMaxCorrectionDays()` |
| `email.ts` | wrapper `nodemailer` dengan mode mock |
| `moods.ts` | 12 definisi mood + validator |
| `password-reset.ts` | pembuatan token reset password |
| `prisma.ts` | Prisma Client singleton dengan `PrismaPg` adapter |
| `roles.ts` | label role + aturan manage/assign role |
| `security-pin.ts` | validasi format PIN 6 digit |
| `studio-notification-email.ts` | komposisi & pengiriman email notifikasi studio |
| `utils.ts` | `cn()` |
| `workday-balance.ts` | `isExtraWorkday()`, dampak saldo request & koreksi |
| `workday-calc.ts` | hari kerja efektif, durasi, label durasi |

## Catatan Teknis & Known Issues

Hal-hal yang perlu diketahui sebelum mengubah kode:

- **`prisma/migrations` tidak ada.** `prisma.config.ts` menunjuk ke folder itu, tapi folder belum dibuat. Pakai `db:push`, jangan `db:migrate`.
- **Middleware tidak memverifikasi signature cookie**, hanya format dan expiry. Proteksi sebenarnya ada di `requireUser()`. Kalau memperkuat, verifikasi HMAC juga di middleware (perlu Web Crypto karena Edge runtime).
- **PIN fallback**: `verifyPin()` di `src/lib/auth.ts` mengembalikan `true` untuk PIN `000000` jika `pinHash` null. Jalur QR login **tidak** memakai fallback ini karena menolak akun `!isPinSet` lebih dulu, jadi nilainya hanya relevan untuk pemeriksaan PIN lain.
- **`wfhReport` overload**: dipakai untuk laporan WFH dan jurnal WFO.
- **Lampiran disimpan sebagai base64 di database**, bukan object storage. Ukuran dibatasi 2MB; `next.config.ts` menaikkan `bodySizeLimit` server action ke 5MB.
- **`@playwright/test` belum terinstall** meski spec dan config-nya ada.
- **`scripts/`** berisi `seed-scenarios.ts` (data E2E) dan `recalculate-workday-balances.ts` (koreksi saldo). Belum terdaftar sebagai npm script.
- **`SICK`/`DISPENSATION` tanpa lampiran hanya bisa dari luar form.** Form pengajuan mewajibkan lampiran untuk kedua tipe ini (`requests/actions.ts:190`), jadi pengajuan baru selalu berdampak saldo 0. Cabang `SICK` tanpa lampiran = `workDayBalance -1` di `getRequestBalanceImpact` tetap hidup dan tercapai lewat `scripts/seed-scenarios.ts` (membuat `Request` SICK tanpa `attachmentUrl`, line 488 & 672), data legacy sebelum aturan lampiran wajib, dan perhitungan koreksi (`getCorrectionBalanceImpact`).
- **`scripts/seed-scenarios.ts` membuat `Request` tanpa `attachmentUrl`**, termasuk `SICK` dan `DISPENSATION` yang di form asli mewajibkan lampiran. Saat di-approve, request tersebut memicu dampak saldo −1. Jalur ini valid untuk uji E2E, tapi jangan dianggap sebagai perilaku form. Kalau `getRequestBalanceImpact` diubah supaya SICK selalu 0, seeder ini jadi anomali diam-diam.
- **Konvensi `dayOfWeek` campur.** `WeeklyWorkRule.dayOfWeek` disimpan dengan dua konvensi: `seed.mjs` dan `getDayOfWeek()` memakai 1–7 (Minggu = 7), sedangkan `/settings` (`DISPLAY_ORDER = [1,2,3,4,5,6,0]`) dan `isExtraWorkday()` (`getUTCDay()`) memakai 0–6 (Minggu = 0). Akibatnya data live punya **dua baris Minggu** (`0` dan `7`) per studio, dan lookup Minggu di `isExtraWorkday()` selalu meleset ke fallback. Belum diperbaiki.
- **Dead code di `/settings`**: `geofence-settings-client.tsx` tidak di-import siapa pun, `updateStudioGeofenceAction` hanya dipanggil file itu, dan `updateMaxCorrectionDaysAction` tidak dipanggil sama sekali (fungsinya digantikan `updateHelpRulesAction`).
- **Field `AttendancePolicy` yang tidak dipakai**: `sickCutoffMinutes`, `permissionNoticeHours`, `lateSameDayMakeup`, `alphaOtherDayMakeup` ada di schema tapi tidak dibaca kode mana pun. Yang benar-benar dipakai hanya `checkInTime`, `checkOutTime`, `graceMinutes`, dan `alphaCutoffTime`.

## Dokumen Terkait

- `docs/PRD_FINAL.md` — PRD produk
- `docs/WORKDAY_BALANCE_RULES.md` — aturan saldo hari kerja
- `docs/ATTENDANCE_MOOD_RULES.md` — aturan mood harian
- `docs/DAILY_SIGNALS_RULES.md` — aturan sinyal harian dashboard
- `docs/ATTENDANCE_REPORT_CORRECTION_CHANGE_PLAN.md` — rencana perubahan laporan & koreksi
- `docs/DASHBOARD_ATTENDANCE_UX_CHANGE_PLAN.md` — rencana UX dashboard
- `docs/MANUAL_TESTING.md` — skenario testing manual
- `docs/NEON_DATABASE.md` — panduan Neon
- `docs/LOCAL_DATABASE.md` — panduan PostgreSQL lokal (opsional, lama)

## Konvensi Kerja

- Baca dokumen ini sebelum coding.
- Jangan commit `.env`.
- Jangan menaruh password Neon asli di dokumen.
- Jangan menghapus keputusan PRD lama tanpa konfirmasi user.
- Ikuti pola existing: Next.js App Router + Server Action + shadcn + Prisma.
- Gunakan `src/lib/attendance-time.ts` untuk semua perhitungan waktu, jangan `Date` mentah untuk zona waktu.
- Semua perhitungan saldo lewat `src/lib/workday-balance.ts`.
- Saat memakai PowerShell Windows, gunakan `npm.cmd` jika `npm` diblokir execution policy.
