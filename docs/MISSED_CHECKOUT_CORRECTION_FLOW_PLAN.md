# Rencana Pengembangan Flow Koreksi Wajib untuk Missing Check-out & Penghapusan `/member/presensi`

> **Branch Kerja:** `feat/missed-checkout-correction-flow` (dibuat dari `development`, bukan commit langsung ke `main`).
> **Status:** Perencanaan (belum ada perubahan kode aplikasi).

Dokumen ini adalah **rencana implementasi** (belum ada perubahan kode) untuk:
1. Memperbarui alur *Missed Check-out* agar check-in baru ditahan dan langsung memunculkan **Dialog Peringatan Wajib + Form Koreksi Waktu Check-out** (tidak bisa ditutup sampai koreksi disubmit).
2. **Menghapus halaman `/member/presensi`** (scan WFO dipusatkan penuh di **`/login`** & **`/checkout`**) serta **memindahkan halaman riwayat ke `/member/riwayat`**.

---

## 1. Ringkasan Keputusan Desain (`/grill-me`)

1. **Pusat Scan QR WFO di `/login` & `/checkout` (Hapus `/member/presensi`):**
   - Halaman `/member/presensi` (`page.tsx`, `qr-scanner-form.tsx`, `check-in.ts`, `check-out.ts`) **dihapus total**. Seluruh scan WFO check-in/out berjalan lewat `QrLoginScanner` di `/login` (dan `/checkout`).
   - Halaman riwayat dipindahkan dari `/member/presensi/riwayat` keluar menjadi **`/member/riwayat`** (`src/app/(dashboard)/member/riwayat/`).
   - Komponen & action non-QR yang masih dipakai aktif oleh Dashboard (`WfhForm`, `WfoJournalForm`, `submitWfhAttendanceAction`, `saveWfoJournalAction`, `createPersonalQrCredentialAction`) dipindahkan ke `src/app/(dashboard)/member/_components/` dan `src/app/(dashboard)/member/_actions/` sehingga folder `src/app/(dashboard)/member/presensi/` bersih terhapus.
2. **Blocking + Dialog Koreksi Wajib Sebelum Check-in:**
   - Jika member memiliki record hari kerja sebelumnya (`attendanceDate < today`) dengan `checkInAt != null`, `checkOutAt == null`, status kerja (`PRESENT`, `ON_TIME`, `LATE`, `WFH`), **dan belum memiliki `AttendanceCorrection` berstatus `PENDING`** (atau `APPROVED`):
     - Check-in hari ini **ditahan (blocked)** di **semua titik check-in aktif**: **QR Scanner (`/login`)** dan **WFH Check-in (`Dashboard /member` & `/admin`)**.
     - **Check-out hari ini tidak ikut terblokir** — pemblokiran hanya berlaku saat melakukan **check-in baru**.
3. **Dialog Wajib Muncul Sebelum Redirect Dashboard (`/login`) & di Check-in Card:**
   - Pada **`/login` QR Scanner (`QrLoginScanner`)**: tepat setelah QR + PIN tervalidasi dan session cookie diset, jika terdeteksi *unresolved missed check-out*, `attendWithQrFlow` menahan check-in hari ini dan **langsung memunculkan Dialog Peringatan + Form Koreksi Check-out di halaman `/login`** (menggantikan posisi modal PIN, **sebelum redirect ke Dashboard / Mood**).
   - Setelah koreksi berhasil disubmit, dialog tertutup dan sistem **otomatis melanjutkan proses check-in hari ini** lalu redirect ke `/member/mood`.
   - Pada **Dashboard (`/member` & `/admin`)**: jika terdeteksi *unresolved missed check-out* sebelum user check-in hari ini, tampilkan Dialog wajib yang sama dan kunci tombol `Scan In` / form `WFH Check-in` hingga koreksi disubmit.
   - **Non-dismissible Dialog:** Dialog tidak memiliki tombol close (`showCloseButton={false}`) dan memblokir penutupan via `Escape` maupun klik luar backdrop.
4. **Aturan Validasi Form Koreksi & Edge Case:**
   - **Read-only context:** Tanggal absensi (`attendanceDate`), Mode kerja (`WFO`/`WFH`), Status (`ON_TIME`/`LATE`/`WFH`), dan **Jam Check-in aktual** (dari `record.checkInAt` zona `Asia/Jakarta`).
   - **Input wajib:** **Jam Check-out (`proposedCheckOutTime`)**, **Alasan (`reason`)**, dan **Activity Report / Journal (`wfhReport`)** dengan logika adaptif **untuk WFO maupun WFH**:
     - Cek kolom `record.wfhReport` (yang dipakai untuk *WFO Journal* maupun *WFH Work Report*):
     - **Jika sudah ada (`record.wfhReport?.trim()`):** tampilkan field *WFO Work Journal* / *WFH Work Report* dalam status **`readOnly`** (tidak perlu diinput ulang).
     - **Jika kosong:** field **wajib diisi** sebelum submit (baik `WFO` maupun `WFH`), disimpan ke `AttendanceCorrection.wfhReport`, dan otomatis disalin ke `AttendanceRecord.wfhReport` saat Admin me-`APPROVE` (`wfhPlan` WFH tetap diambil otomatis dari record lama).
   - **Durasi minimum kerja:** Tetap memvalidasi durasi minimum studio (`proposedCheckOutTime - checkInTime >= scheduledDurationMinutes` dari `AttendancePolicy`).
   - **Pengecualian `maxCorrectionDays`:** Khusus koreksi *missed check-out*, pengajuan **tetap diizinkan meskipun sudah melewati `maxCorrectionDays`** agar member tidak terkunci permanen.
   - **Jika Koreksi Di-`REJECT` Admin:** Record kembali menjadi *unresolved missed check-out* sehingga member wajib mengajukan koreksi ulang pada check-in berikutnya.
   - **Zero ekstra round-trip & penghematan beban Neon/Vercel:**
     - **Parallel + Reuse Policy di Dashboard:** Query `findUnresolvedMissedCheckoutRecord` dijalankan **paralel di dalam `Promise.all` existing** pada `getMemberDashboardData` / `getAdminDashboardData`, dan serializer memakai **`attendancePolicy` yang sudah di-fetch** (0 query policy duplikat).
     - **Zero query di SSR `/login`:** Halaman `/login` (`LoginPage`) tidak men-query missed check-out saat dibuka — pengecekan hanya berjalan di dalam `Promise.all` existing milik `attendWithQrFlow` ketika member scan QR untuk check-in.
     - **Single Combined Server Action di `/login`:** Submit koreksi + lanjut check-in hari ini dieksekusi dalam **1 Server Action tunggal** (`submitMissedCheckoutAndCheckInAction`) menggunakan koordinat GPS & context dari scan awal (tanpa `processQrAttendance` kedua, tanpa re-poll GPS, dan memangkas 50% round-trip DB/Vercel).
     - **Trim `revalidatePath` saat status `PENDING`:** Submit koreksi `PENDING` tidak memanggil `revalidateAttendanceRiwayat()` / `/laporan-presensi` (karena `AttendanceRecord` belum berubah sampai Admin approve); cukup `revalidateRequests()` + `revalidateDashboard()`.

---

## 2. Bagian A — Penghapusan `/member/presensi` & Pemindahan `/member/riwayat`

### A1. Pindah Folder & Relokasi Asset Aktif

| Asal (`src/app/(dashboard)/member/presensi/...`) | Tujuan / Tindakan |
| :--- | :--- |
| `page.tsx`, `_components/qr-scanner-form.tsx`, `_actions/check-in.ts`, `_actions/check-out.ts`, `actions.ts` | **Hapus** (scan WFO digantikan sepenuhnya oleh `/login` & `/checkout`) |
| `riwayat/*` | **Pindah** ke `src/app/(dashboard)/member/riwayat/*` (URL menjadi `/member/riwayat`) |
| `_components/wfh-form.tsx`, `_components/wfo-journal-form.tsx` | **Pindah** ke `src/app/(dashboard)/member/_components/` |
| `_actions/wfh.ts`, `_actions/journal.ts`, `_actions/qr.ts`, `_actions/shared.ts` | **Pindah** ke `src/app/(dashboard)/member/_actions/` + buat barrel re-export `member/_actions/attendance.ts` (atau impor langsung per action sesuai `use server`) |

### A2. Pembaruan Seluruh Referensi URL & Import

1. **Sidebar & Breadcrumb:**
   - [`src/components/layout/app-sidebar.tsx`](file:///Users/mm/code/mahateams-new-gen/src/components/layout/app-sidebar.tsx) (baris 117 & 142): ubah `href: "/member/presensi/riwayat"` → `href: "/member/riwayat"`.
   - [`src/components/layout/dashboard-breadcrumbs.tsx`](file:///Users/mm/code/mahateams-new-gen/src/components/layout/dashboard-breadcrumbs.tsx) (baris 27): hapus key `presensi: "Attendance"` (`riwayat: "History"` tetap dipakai untuk `/member/riwayat`).
2. **Dashboard Cards & Form Imports:**
   - [`src/app/(dashboard)/member/_components/checkin-card.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/_components/checkin-card.tsx): update import `WfhForm`, `WfoJournalForm` ke `./wfh-form`, `./wfo-journal-form`, dan link `<Link href="/member/riwayat">`.
   - [`src/app/(dashboard)/admin/_components/personal-today-card.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/admin/_components/personal-today-card.tsx): update import ke `@/app/(dashboard)/member/_components/...`, dan link `<Link href="/member/riwayat">`.
   - [`src/app/(dashboard)/member/_components/qr-card-panel.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/_components/qr-card-panel.tsx) & [`src/app/(dashboard)/admin/_components/personal-tab.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/admin/_components/personal-tab.tsx): update import `createPersonalQrCredentialAction` ke `@/app/(dashboard)/member/_actions/qr`.
   - [`src/app/(dashboard)/member/_components/wfh-form.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/_components/wfh-form.tsx) & `wfo-journal-form.tsx`: update import server action ke `../_actions/wfh` & `../_actions/journal`.
3. **Revalidation & Allowlist:**
   - [`src/lib/infra/revalidate.ts`](file:///Users/mm/code/mahateams-new-gen/src/lib/infra/revalidate.ts): hapus `revalidatePath("/member/presensi")` (baris 17, 55), ubah `"/member/presensi/riwayat"` → `"/member/riwayat"` (baris 56, 66).
   - [`scripts/file-size-allowlist.json`](file:///Users/mm/code/mahateams-new-gen/scripts/file-size-allowlist.json): hapus 3 entri `member/presensi` (`qr-scanner-form.tsx`, `actions.ts`, `page.tsx`) dan update `app/(dashboard)/member/presensi/riwayat/page.tsx` → `app/(dashboard)/member/riwayat/page.tsx`.
   - [`docs/PROJECT_CONTEXT.md`](file:///Users/mm/code/mahateams-new-gen/docs/PROJECT_CONTEXT.md): sinkronkan matriks route (`/member/riwayat`, tanpa `/member/presensi`).

---

## 3. Bagian B — Arsitektur Flow Koreksi Wajib Missing Check-out

### B1. Domain & Data Access (`src/lib/attendance/` & `src/data/`)

1. **[`src/lib/attendance/missed-checkout-notify.ts`](file:///Users/mm/code/mahateams-new-gen/src/lib/attendance/missed-checkout-notify.ts)**:
   - Tambah/perbarui query `findUnresolvedMissedCheckoutRecord(userId, beforeDate)`:
     ```ts
     where: {
       userId,
       checkInAt: { not: null },
       checkOutAt: null,
       attendanceDate: { lt: beforeDate },
       status: { in: ["PRESENT", "ON_TIME", "LATE", "WFH"] },
       corrections: {
         none: {
           status: { in: ["PENDING", "APPROVED"] },
         },
       },
     }
     ```
   - `select`: `id`, `attendanceDate`, `status`, `workMode`, `checkInAt`, `wfhPlan`, `wfhReport`, `ownerStudioId`, `locationStudioId`.
   - **Reuse policy tanpa query duplikat:** `serializeMissedCheckoutPrompt(record, policy)` menerima `policy` (`checkInTime`, `checkOutTime`) dari caller (`getMemberDashboardData`, `getAdminDashboardData`, `attendWithQrFlow`) yang memang sudah mengambil `attendancePolicy` dalam `Promise.all`, sehingga **0 query policy tambahan**.

2. **[`src/data/corrections.ts`](file:///Users/mm/code/mahateams-new-gen/src/data/corrections.ts)**:
   - Perkaya `getOwnedAttendanceRecord` dan `getCorrectableRecords` agar menyertakan `workMode`, `checkInAt`, `checkOutAt`, `wfhPlan`, `wfhReport`.

3. **[`src/data/member-dashboard.ts`](file:///Users/mm/code/mahateams-new-gen/src/data/member-dashboard.ts) & [`src/data/admin-dashboard.ts`](file:///Users/mm/code/mahateams-new-gen/src/data/admin-dashboard.ts)**:
   - Jalankan `findUnresolvedMissedCheckoutRecord(userId, todayDate)` **paralel di dalam `Promise.all` existing** (`0ms` latency tambahan), lalu return `todayRecord?.checkInAt ? null : serializeMissedCheckoutPrompt(missedRecord, attendancePolicy)` sehingga **tidak ada query sekuensial ekstra**. Note: di `/login/page.tsx` SSR, jangan jalankan query ini (`0` beban saat membuka halaman login).

---

### B2. Server Actions Check-in & Koreksi

1. **Action Baru (Single Round-Trip) — `src/app/(dashboard)/member/corrections/_actions/submit-missed-checkout.ts`**:
   - Signature mendukung **mode standalone** (Dashboard) **dan mode combined check-in** (`/login` QR, 1 round-trip):
     ```ts
     export async function submitMissedCheckoutCorrectionAction(input: {
       recordId: string;
       proposedCheckOutTime: string;
       reason: string;
       wfhReport?: string;
       autoCheckIn?: {
         qrUid: string;
         action?: string;
         latitude: number;
         longitude: number;
       };
     }): Promise<{
       success: boolean;
       error?: string;
       nextMissedRecord?: MissedCheckoutPromptData | null;
       redirectUrl?: string;
     }>
     ```
   - Validasi & optimasi server:
     1. `requireAnyRole(["ADMIN", "MEMBER"])` & verifikasi kepemilikan `record` + `isMissedCheckout(record)` + belum ada `PENDING` correction.
     2. `proposedCheckInTime` dihitung langsung dari `record.checkInAt` aktual (`Asia/Jakarta`), tidak mengandalkan input client.
     3. Validasi format `proposedCheckOutTime` (`HH:mm`) & durasi minimum `checkOutMinutes - checkInMinutes >= scheduledDurationMinutes` berdasar `AttendancePolicy` studio `record`.
     4. Cek `record.wfhReport?.trim()`:
        - Jika **sudah ada**, pertahankan nilainya (tidak diubah oleh koreksi);
        - Jika **kosong**, **wajib isi `wfhReport`** baik untuk `WFO` maupun `WFH`, dan simpan ke `AttendanceCorrection.wfhReport` (`wfhPlan` diambil dari `record.wfhPlan ?? null` bila WFH).
     5. **Kecualikan `maxCorrectionDays`** untuk kasus *missed check-out* ini.
     6. Simpan `AttendanceCorrection` (`status: "PENDING"`), lalu cek apakah masih ada `nextMissedRecord`.
     7. **Single combined check-in:** Jika `autoCheckIn` dikirim **dan tidak ada lagi `nextMissedRecord`**, langsung jalankan `attendWithQrFlow` di pemanggilan server yang sama menggunakan `qrUid` + `latitude`/`longitude` yang sudah di-capture sebelumnya (hemat 1x round-trip GPS + 1x cold invoke Vercel + 1 set query studio/user!), kembalikan `redirectUrl: "/member/mood"`.
     8. **Revalidation hemat (`PENDING` only):** Cukup panggil `revalidateRequests()` + `revalidateDashboard(currentUser.role, currentUser.id)` — **jangan panggil `revalidateAttendanceRiwayat()`** pada submit `PENDING` agar `/laporan-presensi` & `/member/riwayat` tidak di-invalidate sia-sia sebelum Admin approve.

2. **Perbaikan Approval Koreksi untuk WFO Report (`admin/corrections/actions.ts` & `approval-detail-dialogs.tsx`):**
   - Di [`src/app/(dashboard)/admin/corrections/actions.ts`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/admin/corrections/actions.ts#L216-L220): pindahkan `wfhReport: correction.wfhReport ?? record.wfhReport` agar diterapkan pada `tx.attendanceRecord.update` **untuk `WFO` maupun `WFH`** (saat ini hanya ditulis bila `isWfh === true`).
   - Di [`src/app/(dashboard)/admin/requests/_components/approval-detail-dialogs.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/admin/requests/_components/approval-detail-dialogs.tsx#L171): sesuaikan label header agar kontekstual (`WFO Work Journal` jika record/koreksi WFO, `WFH Report` jika WFH).

3. **Guard Sebelum Check-in di 2 Jalur Aktif (Pasca Penghapusan `/member/presensi`):**
   - **[`src/app/(auth)/login/_actions/qr-attend.ts`](file:///Users/mm/code/mahateams-new-gen/src/app/(auth)/login/_actions/qr-attend.ts)** (`attendWithQrFlow`):
     - Pada cabang `!existingRecord` (check-in WFO baru, setelah validasi lokasi/libur/mode), cek `findUnresolvedMissedCheckoutRecord`.
     - Jika ditemukan: panggil `completeQrAuthentication` dengan `{ success: false, code: "MISSED_CHECKOUT_REQUIRED", missedRecord }` — **catatan penting:** `completeQrAuthentication` di [`qr-login.ts`](file:///Users/mm/code/mahateams-new-gen/src/app/(auth)/login/_actions/qr-login.ts) harus tetap men-set session cookie saat `MISSED_CHECKOUT_REQUIRED` agar client terautentikasi untuk men-submit Server Action dialog koreksi langsung dari `/login` tanpa redirect!
   - **[`src/app/(dashboard)/member/_actions/wfh.ts`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/_actions/wfh.ts)** (`submitWfhAttendanceAction`, pindahan dari `presensi/_actions/wfh.ts`):
     - Pada cabang `isCheckIn`, cek `findUnresolvedMissedCheckoutRecord`. Jika ada -> `redirect(`${dashboardPath}?blocked=missed-checkout`)`.

---

### B3. UI Components (`shadcn` + Mobile-Responsive, Mematuhi Budget Baris)

1. **Komponen Baru Reusable: `src/components/widgets/missed-checkout-dialog.tsx`** (~`165 / 200` baris):
   - Berbasis `shadcn` `Dialog` (`showCloseButton={false}`, block `ESC` & outside click), `Badge`, `Input` (`type="time"`), `Textarea`, `Button`.
   - Mobile-first (`w-[calc(100vw-1rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto`), context grid `grid-cols-2`, touch target `min-h-11`, `tabular-nums`, feedback error inline (termasuk validasi durasi minimum sebelum submit).
   - Field **Activity Report / Journal** (`"WFO Work Journal"` atau `"WFH Work Report"`): jika `existingReport` ada → `readOnly` dengan badge `"Saved"`; jika `needsReport === true` (kosong) → **wajib diisi** untuk WFO maupun WFH.

2. **Integrasi `/login` (`QrLoginScanner`) — Sebelum Redirect Dashboard (1 Round-Trip):**
   - [`src/app/(auth)/login/_components/qr-login-scanner.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(auth)/login/_components/qr-login-scanner.tsx):
     - Simpan posisi GPS terakhir (`lastCoordsRef`) saat `processQrAttendance` memanggil `getCurrentPosition()` sekali saja.
     - Saat `res.code === "MISSED_CHECKOUT_REQUIRED"`, tutup modal PIN (`isPinModalOpen`) dan langsung buka `<MissedCheckoutCorrectionDialog />` dengan `missedCheckoutPrompt = res.missedRecord` + `autoCheckIn={{ qrUid: scannedQrUid, action, latitude, longitude }}`.
     - Saat submit sukses tanpa `nextMissedRecord`: server action sudah langsung mengeksekusi check-in WFO hari ini dan mengembalikan `redirectUrl` (`/member/mood`), sehingga client langsung `window.location.href = res.redirectUrl` dalam **1 request saja tanpa re-poll GPS**.

3. **Integrasi Dashboard (`/member` & `/admin`) & `/member/riwayat`:**
   - `MemberCheckinCard` & `PersonalTodayCard`: terima `unresolvedMissedCheckout`, auto-buka `<MissedCheckoutCorrectionDialog />` saat belum check-in hari ini, tahan tombol `Scan In` & form `WFH` sampai koreksi disubmit (`router.refresh()`).
   - [`member/mood/page.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/mood/page.tsx): pakai `findUnresolvedMissedCheckoutRecord` agar tidak menampilkan reminder jika koreksi sudah `PENDING`.
   - [`member/corrections/correction-form-client.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/member/corrections/correction-form-client.tsx) & `actions.ts`: smart prefill `checkInAt` & `workMode` dari `preselectedRecord` (dari link riwayat `/member/riwayat` atau notifikasi) + pengecualian `maxCorrectionDays` untuk missed check-out.

---

## 4. Rencana Verifikasi

1. **Automated Gate:** `npm run typecheck && npm run lint && npm test && npm run check-file-size`.
2. **Skenario Fungsional & Route Check (Desktop + Mobile `375px`):**
   - `/member/presensi` mengembalikan 404 (dihapus total); `/member/riwayat` berjalan normal dari Sidebar, Dashboard button (`History`), dan mobile calendar.
   - Scan QR check-in di `/login` saat punya missed check-out -> PIN modal berganti ke `MissedCheckoutCorrectionDialog` **sebelum redirect** -> tidak bisa di-close/ESC -> isi jam check-out valid + alasan (+ WFH Report jika kemarin WFH) -> submit -> koreksi tersimpan `PENDING` dan **check-in hari ini otomatis berjalan ke `/member/mood`**.
   - Check-in WFH di Dashboard saat punya missed check-out -> dialog wajib muncul & form WFH terkunci hingga koreksi disubmit.
   - Kasus Admin me-`REJECT` koreksi -> member kembali diminta koreksi ulang di check-in berikutnya.
