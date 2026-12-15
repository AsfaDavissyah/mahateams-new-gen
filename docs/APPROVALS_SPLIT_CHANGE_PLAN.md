# Rencana Perubahan: Pemisahan Approval Permission & Approval Correction + Group Sidebar Approvals

> **Branch Kerja:** `feat/split-approvals` (dibuat dari `development`, independen dari branch fitur lain)
> **Status:** Rencana final siap implementasi (`fix` & terverifikasi terhadap codebase terbaru)
> **Skills acuan:** `lean-build`, `shadcn`, `vercel-react-best-practices`
> **Non-Goals:** Tidak ada perubahan skema Prisma, tidak ada query pending-count baru di sidebar/layout, dan tidak mengubah label breadcrumb member.

---

## 1. Latar Belakang & Tujuan

Saat ini halaman [`src/app/(dashboard)/admin/requests/page.tsx`](../src/app/(dashboard)/admin/requests/page.tsx) mengeksekusi **4 query database sekaligus** (`getPendingRequests`, `getHistoryRequests`, `getPendingCorrections`, `getHistoryCorrections`) serta memuat komponen dua tab (`Leave & WFH Requests` dan `Attendance Corrections`) dalam [`approvals-tabs-client.tsx`](../src/app/(dashboard)/admin/requests/approvals-tabs-client.tsx), sementara [`src/app/(dashboard)/admin/corrections/page.tsx`](../src/app/(dashboard)/admin/corrections/page.tsx) hanya melakukan redirect ke `/admin/requests?tab=corrections`.

Pemisahan ini bertujuan untuk:
1. Memangkas query DB dan ukuran payload RSC per halaman approval sekitar **50%** dengan memisahkan route **Approval Permission** (`/admin/requests`) dan **Approval Correction** (`/admin/corrections`).
2. Mengubah link navigasi `Approvals` di sidebar (`SUPER_ADMIN` dan `ADMIN`) menjadi group collapsible dengan dua sub-menu: **Approval Permission** dan **Approval Correction**.

---

## 2. Rincian Perubahan per File

### A. Pemisahan Halaman & Komponen Approval

1. **Komponen client terpisah tanpa `Tabs`:**
   - Buat `src/app/(dashboard)/admin/requests/requests-approval-client.tsx`: hanya me-render `SearchInput`, `RequestsPendingTable`, dan `RequestsHistoryTable` (tanpa import tabel/helper koreksi).
   - Buat `src/app/(dashboard)/admin/corrections/corrections-approval-client.tsx`: hanya me-render `SearchInput`, `CorrectionsPendingTable`, dan `CorrectionsHistoryTable` (tanpa import tabel/helper request).
   - Hapus `src/app/(dashboard)/admin/requests/approvals-tabs-client.tsx` karena tab gabungan tidak lagi digunakan.
   - Pindahkan komponen tabel khusus koreksi (`corrections-pending-table.tsx`, `corrections-history-table.tsx`) dari `admin/requests/_components/` ke `src/app/(dashboard)/admin/corrections/_components/` agar sesuai struktur kolokasi terbaru per konteks, dan tempatkan komponen/helper bersama (`approvals-helpers.ts` termasuk shared hook `useTableSort`, serta `approval-detail-dialogs.tsx`) di `src/app/(dashboard)/admin/_components/` (mempertahankan dukungan label kontekstual `WFO Work Journal` / `WFH Work Report` di `approval-detail-dialogs.tsx`, serta menjaga ukurannya tetap di bawah batas `200` baris — saat ini `195/200` baris — sesuai `scripts/check-file-size.mjs`).

2. **Route `/admin/requests` (`src/app/(dashboard)/admin/requests/page.tsx`):**
   - Jika query `params.tab === "corrections"`, langsung `redirect("/admin/corrections")` agar link atau bookmark lama tetap berfungsi.
   - Hanya panggil `getPendingRequests(userScope)` dan `getHistoryRequests(userScope)` via `Promise.all`.
   - Render `PageHeader` (`Approval Permission`) + `ToastNotificationListener` (`successMessages` + tambahkan `errorMessages`: `invalid-action`, `review-failed`, `not-found` agar selaras dengan redirect error di `admin/requests/actions.ts`) + `RequestsApprovalClient`.

3. **Route `/admin/corrections` (`src/app/(dashboard)/admin/corrections/page.tsx`):**
   - Ganti redirect murni menjadi Server Component page penuh (tetap berada di bawah `src/app/(dashboard)/admin/layout.tsx` yang menjaga akses `["ADMIN", "SUPER_ADMIN"]`).
   - Bangun `recordUserScope` dan hanya panggil `getPendingCorrections(recordUserScope)` dan `getHistoryCorrections(recordUserScope)` via `Promise.all`.
   - Render `PageHeader` (`Approval Correction`) + `ToastNotificationListener` (`approve`, `reject`, `deleted`, plus `errorMessages`: `invalid-action`, `review-failed`, `not-found`) + `CorrectionsApprovalClient`.

### B. Redirect Action & Revalidation

1. **[`src/app/(dashboard)/admin/corrections/actions.ts`](../src/app/(dashboard)/admin/corrections/actions.ts):**
   - Ubah 6 target `redirect("/admin/requests?...")` menjadi `redirect("/admin/corrections?...")` di `reviewCorrectionAction` dan `deleteCorrectionAction` (baris 289, 296, 300, 316, 322, 416).
2. **[`src/lib/infra/revalidate.ts`](../src/lib/infra/revalidate.ts):**
   - Tambahkan `revalidatePath("/admin/corrections")` di `revalidateRequests()` (dipanggil juga oleh `member/corrections/_actions/submit-missed-checkout.ts` dan `member/corrections/actions.ts`, selain mutasi review/delete di `admin/corrections/actions.ts`) agar cache `/admin/corrections` ikut tervalidasi saat ada pengajuan koreksi baru maupun review.
3. **[`docs/PROJECT_CONTEXT.md`](../docs/PROJECT_CONTEXT.md):**
   - Sinkronkan matriks route `/admin/corrections` setelah tidak lagi menjadi redirect murni.

### C. Navigasi Sidebar Group `Approvals`

1. **[`src/components/layout/app-sidebar.tsx`](../src/components/layout/app-sidebar.tsx):**
   - Gunakan primitif `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent` (`src/components/ui/collapsible.tsx`, berbasis `@base-ui/react/collapsible`, gunakan prop `render={<SidebarMenuButton tooltip="Approvals" ... />}` tanpa `asChild`) dan `SidebarMenuSub`, `SidebarMenuSubItem`, `SidebarMenuSubButton` (`src/components/ui/sidebar.tsx`).
   - **Handling `collapsible="icon"` (`SUPER_ADMIN`):** Karena `SidebarMenuSub` memiliki `group-data-[collapsible=icon]:hidden`, ketika `state === "collapsed"`, klik trigger `Approvals` harus memanggil `setOpen(true)` dari `useSidebar()` agar sidebar otomatis expand dan submenu terlihat (atau buka state collapsible sekaligus).
   - Untuk role `SUPER_ADMIN` dan `ADMIN`, ubah menu `Approvals` menjadi parent collapsible dengan 2 anggota submenu (pakai `render={<Link href={...} prefetch={false} />}` agar tidak memicu prefetch `?_rsc=` otomatis):
     - **Approval Permission** → `/admin/requests`
     - **Approval Correction** → `/admin/corrections`
   - Auto-expand group `Approvals` ketika pathname berada di `/admin/requests` atau `/admin/corrections`, dan tampilkan active state sesuai sub-route aktif.
   - Ekstrak definisi tipe/data menu ke `src/components/layout/app-sidebar-nav.ts` bila perlu agar `app-sidebar.tsx` tetap ramping dan sinkron dengan `scripts/file-size-allowlist.json`.
   - Role `MEMBER` tidak menampilkan menu `Approvals`.

---

## 3. Verifikasi & Kriteria Selesai

1. Jalankan `npm run verify` (`tsc --noEmit && eslint src --max-warnings=0 && vitest run && next build && node scripts/check-file-size.mjs`) dan pastikan exit code `0`.
2. Uji rute dan mutasi:
   - `/admin/requests`: hanya menampilkan tabel request permission, dan aksi approve/reject/delete redirect kembali ke `/admin/requests?success=...`.
   - `/admin/corrections`: hanya menampilkan tabel koreksi presensi, dan aksi approve/reject/delete redirect kembali ke `/admin/corrections?success=...`.
   - `/admin/requests?tab=corrections`: otomatis redirect ke `/admin/corrections`.
   - Link langsung di `studio-monitor.tsx`, `approvals-summary-card.tsx`, dan email notifikasi `src/lib/signals/studio-notification-email.ts` menuju masing-masing route tanpa redirect ganda.
3. Uji navigasi sidebar:
   - Untuk `SUPER_ADMIN` dan `ADMIN`, group collapsible `Approvals` memuat **Approval Permission** dan **Approval Correction**, otomatis terbuka saat salah satu halaman aktif, tetap memakai `prefetch={false}`, dan saat sidebar dalam mode `collapsed` (`SUPER_ADMIN`), klik ikon `Approvals` otomatis meng-expand sidebar agar submenu langsung dapat dipilih.
