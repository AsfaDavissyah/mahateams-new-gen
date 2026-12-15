# Rencana Pengelompokan Struktur File & Folder Berdasarkan Fungsi & Konteks

Dokumen ini adalah **rencana reorganisasi struktur codebase** (khusus perencanaan, belum ada perubahan file) agar seluruh file terkelompok rapi sesuai fungsi, boundary server/client, dan konteks domainnya tanpa mengubah URL route maupun perilaku aplikasi.

Disusun berdasarkan audit langsung seluruh `src/`, root project, `scripts/`, dan `tests/` dengan mengacu pada:
- **Next.js 16 Project Organization** (`node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` — private folders `_components/`, `_actions/`, route groups `(auth)` & `(dashboard)`).
- **`safe-refactor`**: satu *ownership boundary* per tahap, intermediate state selalu buildable (`npm run verify` wajib hijau di akhir tiap tahap), tanpa perubahan fitur/perilaku.
- **`vercel-react-best-practices`**: hindari barrel file `index.ts` (`bundle-barrel-imports`), pisah jelas UI client vs helper server, jaga kolokasi komponen khusus segmen di route terkait.
- **File-size & lint gate**: `scripts/check-file-size.mjs`, `scripts/file-size-allowlist.json`, `eslint.config.mjs`.

---

## Ringkasan Audit Kondisi Saat Ini

| Area | Temuan Saat Ini | Dampak |
| :--- | :--- | :--- |
| **Sampah & Dead Code** | 5 file `grep.exe.stackdump`, `.DS_Store` di `src/` & `src/app/`, `src/data/pickets.ts` (0 byte), serta 5 file/action dengan **0 referensi** (`login-form.tsx`, `geofence-settings-client.tsx` + 2 action di `settings/actions.ts`, `schedule-filter-client.tsx`, `toggle-schedule-button.tsx`). Root repo juga masih berisi `LAPORAN_PROGRES.md` & `walkthrough.md`. | Menambah noise navigasi IDE dan menyembunyikan modul aktif yang sebenarnya. |
| **`src/app/` Kolokasi Campuran** | Sebagian route sudah pakai `_components/`, tetapi banyak segmen masih menaruh action splits (`login.ts`, `check-in.ts`, `create-user.ts`, `mutations.ts`), helper (`roles/_helpers.ts` di samping `roles/_components/roles-helpers.ts`), dan sub-form (`qr-scanner-form.tsx`, `wfh-form.tsx`) sejajar rata dengan `page.tsx`. | Sulit membedakan mana entry route Next.js, mana client controller, mana sub-komponen UI, dan mana helper server action. |
| **`src/components/` Top-Level Flat** | 22 file loose di root `src/components/` mencampur **shell layout** (`app-sidebar`, `dashboard-header`, `nav-*`), **provider/theme** (`theme-provider`, `layout-bg-provider`), **global listeners/appearance**, dan **business widgets** (`daily-signals-banner`, `dashboard-charts`, `personal-work-calendar-client`). | Folder root penuh sesak; komponen shell & widget bisnis sulit dibedakan dari primitif `ui/` dan `shared/`. |
| **`src/lib/` Flat (34 file)** | Mencampur infrastruktur (`prisma`, `auth`, `email`, `cache-tags`, `revalidate`) bersama domain presensi (`attendance-*`, `wfh-check-in`, `missed-checkout`), kalender/saldo kerja (`calendar*`, `workday-*`, `annual-leave`), dan sinyal/notifikasi (`daily-signals`, `moods`). | Sulit melacak batas domain dan dependensi antar-helper. |
| **`src/data/`** | Sudah terpisah sebagai DAL server-only (25 file aktif + 1 file kosong `pickets.ts`). | Cukup dipertahankan flat per entitas (sesuai keputusan `/grill-me`), hanya hapus file kosong. |

---

## Keputusan Arsitektur (`/grill-me`)

1. **Full Layered Grouping tanpa mengubah URL**: merapikan layer `src/app/`, `src/components/`, dan `src/lib/` sesuai fungsi & konteks; `src/data/` tetap flat per entitas.
2. **Konvensi Standar Per Segmen di `src/app/`**:
   - **Root segmen**: hanya file konvensi Next.js (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `actions.ts`, `route.ts`) + **maksimal 1 entry `*-client.tsx`** jika halaman memang dikendalikan oleh 1 client controller.
   - **`_components/`**: semua UI sub-komponen, dialog, form, banner, tabel, tipe UI (`*-types.ts`), dan helper presentasi UI.
   - **`_actions/`**: seluruh pecahan server action, mutation handler, data fetcher segmen, dan helper server-side milik route tersebut (`login.ts`, `check-in.ts`, `create-user.ts`, `fetch-data.ts`, `roles/_helpers.ts`, dll).
3. **Tanpa Barrel `index.ts`**: semua import menunjuk ke path file langsung (`@/lib/attendance/alpha`, `@/components/layout/app-sidebar`) agar tree-shaking optimal (`bundle-barrel-imports`).
4. **Sinkronisasi `scripts/file-size-allowlist.json` & Docs**: setiap file di allowlist yang berpindah lokasi di-update key path-nya di tahap yang sama agar `npm run check:size` tetap konsisten.

---

## Target Pohon Struktur Akhir (`src/` & Root)

```txt
├── .gitignore                        # + *.stackdump
├── docs/
│   ├── archive/                      # LAPORAN_PROGRES.md, walkthrough.md (arsip lama)
│   └── ...                           # Dokumen aktif & rencana implementasi
└── src/
    ├── proxy.ts
    ├── hooks/
    │   └── use-mobile.ts
    ├── app/
    │   ├── (auth)/
    │   │   ├── login/
    │   │   │   ├── page.tsx, actions.ts
    │   │   │   ├── _actions/         # login.ts, pin.ts, qr-attend.ts, qr-login.ts
    │   │   │   └── _components/      # qr-login-scanner.tsx
    │   │   └── ...
    │   ├── (dashboard)/
    │   │   ├── admin/, super-admin/, calendar/, laporan-presensi/, piket/
    │   │   ├── roles/
    │   │   │   ├── page.tsx, loading.tsx, actions.ts, roles-client.tsx
    │   │   │   ├── _actions/         # create-user.ts, update-user.ts, reset-pin.ts, user-helpers.ts
    │   │   │   └── _components/      # role-filters.tsx, role-table.tsx, roles-helpers.ts, dialogs...
    │   │   ├── schedules/
    │   │   │   ├── page.tsx, loading.tsx, actions.ts, schedules-client.tsx
    │   │   │   ├── _actions/         # fetch-data.ts, mutations.ts
    │   │   │   └── _components/      # schedule-grid.tsx, schedule-toolbar.tsx, ...
    │   │   ├── settings/
    │   │   │   ├── page.tsx, actions.ts, settings-client-layout.tsx
    │   │   │   └── _components/      # pindah semua card/client settings dari root ke sini
    │   │   └── member/
    │   │       ├── _actions/         # calendar-actions.ts
    │   │       ├── _components/      # announcement-banner.tsx + existing member widgets
    │   │       ├── presensi/
    │   │       │   ├── page.tsx, actions.ts
    │   │       │   ├── _actions/     # shared.ts, check-in.ts, check-out.ts, journal.ts, qr.ts, wfh.ts
    │   │       │   └── _components/  # qr-scanner-form.tsx, wfh-form.tsx, wfo-journal-form.tsx
    │   │       └── corrections/, laporan-wfh/, mood/, payslips/, requests/, schedules/, team/
    │   └── api/
    ├── components/
    │   ├── layout/                   # Dashboard shell, header, breadcrumbs, sidebar & nav-*
    │   ├── providers/                # ThemeProvider, LayoutBgProvider, ThemeToggle, BackgroundCustomizer, ToastNotificationListener
    │   ├── widgets/                  # Komponen fitur lintas role (charts, announcements, signals, personal calendar, attachment-viewer, confetti)
    │   ├── shared/                   # Primitif komposisi reusable (card, data-table, feedback, filters, form + password-input, status)
    │   └── ui/                       # Vendored shadcn/ui (jangan diubah)
    ├── data/                         # Tetap flat per entitas (25 file server-only aktif; pickets.ts dihapus)
    └── lib/
        ├── infra/                    # prisma.ts, email.ts, cache-tags.ts, revalidate.ts, utils.ts, fonts/
        ├── auth/                     # auth.ts, authorization.ts, roles.ts, security-pin.ts, password-reset.ts, proxy/
        ├── attendance/               # attendance-*, checkout-policy.ts, missed-checkout*, wfh-check-in.ts, qr-card-cache.ts, report-range.ts, attachment-utils.ts
        ├── calendar/                 # calendar.ts, calendar-events.ts, dates.ts, annual-leave.ts, workday-balance.ts, workday-calc.ts
        ├── signals/                  # daily-signals.ts, moods.ts, labels.ts, default-help-rules.ts, studio-notification-email.ts
        └── validation/               # index.ts
```

---

## Tahapan Eksekusi Bertahap (Safe Refactor)

Setiap tahap berdiri sendiri pada satu *ownership boundary* dan **wajib lolos `npm run verify`** sebelum masuk ke tahap berikutnya.

---

### Tahap 1 — Cleanup Sampah, Dead Code & Arsip Root

**Tujuan**: Menghilangkan file sampah/0-referensi sebelum memindahkan file aktif agar import map bersih.

1. **Hapus file dump & macOS metadata**:
   - [`src/.DS_Store`](file:///Users/mm/code/mahateams-new-gen/src/.DS_Store), [`src/app/.DS_Store`](file:///Users/mm/code/mahateams-new-gen/src/app/.DS_Store)
   - `src/app/grep.exe.stackdump`, `src/app/(auth)/login/grep.exe.stackdump`, `src/app/(dashboard)/calendar/grep.exe.stackdump`, `src/app/(dashboard)/roles/grep.exe.stackdump`, `src/app/(dashboard)/super-admin/grep.exe.stackdump`
   - Tambah pola `*.stackdump` dan `.DS_Store` di [`.gitignore`](file:///Users/mm/code/mahateams-new-gen/.gitignore).
2. **Hapus dead code terverifikasi `0` pemanggil**:
   - [`src/data/pickets.ts`](file:///Users/mm/code/mahateams-new-gen/src/data/pickets.ts) (`0` byte, 0 referensi)
   - [`src/components/login-form.tsx`](file:///Users/mm/code/mahateams-new-gen/src/components/login-form.tsx) (`0` referensi)
   - [`src/app/(dashboard)/schedules/schedule-filter-client.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/schedules/schedule-filter-client.tsx) (`0` referensi)
   - [`src/app/(dashboard)/schedules/toggle-schedule-button.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/schedules/toggle-schedule-button.tsx) (`0` referensi)
   - [`src/app/(dashboard)/settings/geofence-settings-client.tsx`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/settings/geofence-settings-client.tsx) (`0` referensi) beserta dua action yatim di [`src/app/(dashboard)/settings/actions.ts`](file:///Users/mm/code/mahateams-new-gen/src/app/(dashboard)/settings/actions.ts) (`updateStudioGeofenceAction` baris 277 & `updateMaxCorrectionDaysAction` baris 391 — verifikasi ulang sebelum hapus).
3. **Rapikan root dokumen historis**:
   - Pindahkan `LAPORAN_PROGRES.md` dan `walkthrough.md` ke `docs/archive/`.

---

### Tahap 2 — Penataan `src/components/` Berdasarkan Konteks

**Tujuan**: Mengosongkan root `src/components/` dari file loose dan mengelompokkannya ke folder fungsional yang jelas.

| File Asal (`src/components/...`) | Target Baru | Konteks |
| :--- | :--- | :--- |
| `app-sidebar.tsx`, `dashboard-breadcrumbs.tsx`, `dashboard-header.tsx`, `dashboard-inset.tsx`, `dashboard-shell.tsx`, `dashboard-shell-wrapper.tsx`, `nav-main.tsx`, `nav-projects.tsx`, `nav-secondary.tsx`, `nav-user.tsx` | `src/components/layout/<file>` | **Shell & Navigasi Dashboard** |
| `theme-provider.tsx`, `layout-bg-provider.tsx`, `theme-toggle.tsx`, `background-customizer-dropdown.tsx`, `toast-notification-listener.tsx` | `src/components/providers/<file>` | **Global Providers, Theme & App Listeners** |
| `active-announcements-client.tsx`, `attachment-viewer.tsx`, `confetti-trigger.tsx`, `daily-signals-banner.tsx`, `dashboard-charts.tsx`, `personal-work-calendar-client.tsx` | `src/components/widgets/<file>` | **Widget Bisnis Lintas-Role** |
| `password-input.tsx` | `src/components/shared/form/password-input.tsx` | **Primitif Input Form Reusable** (~35 baris, masuk budget `components/shared/** <= 120`) |

**Catatan Penting**:
- Update semua import `@/components/...` di `src/app/**`, `src/components/**`, dan `tests/**`.
- Update 6 entri di `scripts/file-size-allowlist.json` (`components/active-announcements-client.tsx`, `components/app-sidebar.tsx`, `components/background-customizer-dropdown.tsx`, `components/confetti-trigger.tsx`, `components/daily-signals-banner.tsx`, `components/dashboard-charts.tsx`, `components/nav-user.tsx`, `components/personal-work-calendar-client.tsx` -> total 8 entri path `components/...`!).
- Cek ulang rule `eslint.config.mjs`: `"src/components/**/*.{ts,tsx}"` sudah otomatis mencakup seluruh subfolder baru.

---

### Tahap 3 — Standarisasi Kolokasi `src/app/` (`_components/` & `_actions/`)

**Tujuan**: Setiap segmen di `src/app/` konsisten memisahkan konvensi Next.js, UI fitur (`_components/`), dan helper action (`_actions/`), tanpa mengubah satu pun URL.

| Segmen Route | Perubahan File |
| :--- | :--- |
| `(auth)/login/` | Pindahkan `login.ts`, `pin.ts`, `qr-attend.ts`, `qr-login.ts` -> `_actions/`; `qr-login-scanner.tsx` -> `_components/` |
| `(dashboard)/member/` | Pindahkan `calendar-actions.ts` -> `_actions/calendar-actions.ts`; `announcement-banner.tsx` -> `_components/announcement-banner.tsx` |
| `(dashboard)/member/presensi/` | Pindahkan `_shared.ts`, `check-in.ts`, `check-out.ts`, `journal.ts`, `qr.ts`, `wfh.ts` -> `_actions/` (rename `_shared.ts` -> `shared.ts`); pindahkan `qr-scanner-form.tsx`, `wfh-form.tsx`, `wfo-journal-form.tsx` -> `_components/` |
| `(dashboard)/member/corrections/` | Pindahkan `correction-record-picker.tsx` -> `_components/correction-record-picker.tsx` (tetap pertahankan `correction-form-client.tsx` sebagai controller utama segmen) |
| `(dashboard)/roles/` | Pindahkan `create-user.ts`, `update-user.ts`, `reset-pin.ts` & `_helpers.ts` -> `_actions/` (`_actions/user-helpers.ts`), menjaga `_components/roles-helpers.ts` khusus helper UI |
| `(dashboard)/schedules/` | Pindahkan `fetch-data.ts`, `mutations.ts` -> `_actions/` (tetap pertahankan `schedules-client.tsx` di root segmen) |
| `(dashboard)/settings/` | Pindahkan `background-settings-card.tsx`, `help-dialogs-settings-client.tsx`, `profile-settings-client.tsx`, `settings-toc-layout.tsx`, `workday-settings-client.tsx` -> `_components/`, sisakan hanya `settings-client-layout.tsx` sebagai controller utama di root segmen |
| `(dashboard)/calendar/` | Pindahkan `page-config.ts` -> `_components/page-config.ts` dan gabungkan form client sekunder (`calendar-event-form-client.tsx`, `holiday-swap-form-client.tsx`) ke `_components/`, sisakan `calendar-grid-client.tsx` di root segmen |
| `(dashboard)/laporan-presensi/` | Pertimbangkan memindahkan `attendance-detail-dialog.tsx`, `attendance-table-body-client.tsx`, `export-client.tsx`, `laporan-presensi-filter-client.tsx` ke `_components/` sementara `laporan-presensi-tabs-client.tsx` menjadi entry utama segmen (perhatikan batas `check-file-size.mjs`: file `_components/*.tsx` maks `200` baris, semua file tersebut sudah di bawah `200` atau cek `wc -l` sebelum pindah) |
| `(dashboard)/super-admin/` & `audit-logs/` | Pindahkan `recent-attendance-table-client.tsx` -> `super-admin/_components/`, dan `audit-logs-filter-client.tsx` ke `audit-logs/_components/` (sisakan `audit-logs-table-client.tsx`) |

**Penyesuaian ESLint & Budget**:
- Pastikan file yang dipindah dari root segmen ke `_components/` tidak melanggar budget `app/**/_components/*.tsx <= 200` baris (jalankan `node scripts/check-file-size.mjs` setelah pemindahan tiap segmen).

---

### Tahap 4 — Pengelompokan Domain di `src/lib/`

**Tujuan**: Mengelompokkan 34 file flat di `src/lib/` ke 6 konteks domain & teknis, tanpa mengubah `src/data/` maupun membuat barrel `index.ts`.

| Target Subfolder (`src/lib/...`) | File yang Dipindahkan |
| :--- | :--- |
| `src/lib/infra/` | `prisma.ts`, `email.ts`, `cache-tags.ts`, `revalidate.ts`, `utils.ts` (+ biarkan atau pindahkan `fonts/geist-base64.ts` -> `infra/fonts/geist-base64.ts`) |
| `src/lib/auth/` | `auth.ts`, `authorization.ts`, `roles.ts`, `security-pin.ts`, `password-reset.ts`, plus pindahkan `proxy/routes.ts` -> `auth/proxy-routes.ts` (atau biarkan `lib/proxy/routes.ts`) |
| `src/lib/attendance/` | `attendance-alpha.ts`, `attendance-messages.ts`, `attendance-report.ts`, `attendance-time.ts`, `checkout-policy.ts`, `missed-checkout.ts`, `missed-checkout-notify.ts`, `wfh-check-in.ts`, `qr-card-cache.ts`, `report-range.ts`, `attachment-utils.ts` |
| `src/lib/calendar/` | `calendar.ts`, `calendar-events.ts`, `dates.ts`, `annual-leave.ts`, `workday-balance.ts`, `workday-calc.ts` |
| `src/lib/signals/` | `daily-signals.ts`, `moods.ts`, `labels.ts`, `default-help-rules.ts`, `studio-notification-email.ts` |
| `src/lib/validation/` | `index.ts` *(sudah terkelompok)* |

**Catatan Penting untuk Tahap 4**:
- **Update seluruh import** di `src/app/`, `src/components/`, `src/data/`, `src/proxy.ts`, `scripts/` (`seed-scenarios.ts`, `recalculate-workday-balances.ts`), dan **`tests/unit/*.test.ts`** (12 unit test banyak meng-import dari `@/lib/*`!).
- **Update [`scripts/check-file-size.mjs`](file:///Users/mm/code/mahateams-new-gen/scripts/check-file-size.mjs#L23-L25)**:
  - Saat ini ada 3 rule path spesifik: `lib/labels.ts` (`150`), `lib/dates.ts` (`60`), `lib/attendance-messages.ts` (`80`). Setelah pindah ke `lib/signals/labels.ts`, `lib/calendar/dates.ts`, dan `lib/attendance/attendance-messages.ts`, sesuaikan regex atau nama path di `BUDGETS` serta entri `lib/...` di [`scripts/file-size-allowlist.json`](file:///Users/mm/code/mahateams-new-gen/scripts/file-size-allowlist.json) (`lib/attendance-alpha.ts`, `lib/auth.ts`, `lib/daily-signals.ts`, `lib/default-help-rules.ts`, `lib/studio-notification-email.ts`, `lib/workday-balance.ts`, `lib/workday-calc.ts`).
- **Update [`eslint.config.mjs`](file:///Users/mm/code/mahateams-new-gen/eslint.config.mjs#L26)**:
  - Ganti rule larangan import `@/lib/prisma` menjadi `@/lib/infra/prisma`.

---

### Tahap 5 — Sinkronisasi Dokumentasi Teknis

1. Update [`docs/PROJECT_CONTEXT.md`](file:///Users/mm/code/mahateams-new-gen/docs/PROJECT_CONTEXT.md):
   - Perbarui inventaris direktori (`src/proxy.ts` menggantikan referensi lama `src/middleware.ts`, struktur subfolder `src/components/` & `src/lib/`, konvensi `_components/` & `_actions/`).
2. Tandai penyelesaian pembersihan F12 (`geofence-settings-client.tsx` & allowlist sync) bila disekaliguskan.

---

## Gate Verifikasi Wajib (Setiap Selesai 1 Tahap)

```bash
npm run verify
```
Yang mengeksekusi berurutan:
1. `tsc --noEmit` — pastikan semua relokasi path import di `src/`, `scripts/`, dan `tests/` valid.
2. `eslint src --max-warnings=0` — pastikan rule boundary server/client & import `@/lib/infra/prisma` tetap tegak.
3. `vitest run` — pastikan seluruh unit test di `tests/unit/` hijau pasca relokasi `src/lib/`.
4. `next build` — pastikan App Router & Server/Client bundling Next.js 16 sukses tanpa error route atau circular dependency.
5. `node scripts/check-file-size.mjs` — pastikan 0 pelanggaran budget ukuran file.
