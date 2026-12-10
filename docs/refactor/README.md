# Rencana Refactor — MahaTeams New Gen (Kolega)

> **Dokumen kerja.** Sumber kebenaran kondisi aktual tetap [`docs/PROJECT_CONTEXT.md`](../PROJECT_CONTEXT.md).
> Baseline diukur dari kode, bukan dari PRD.

Baseline: Next.js **16.2.9** · App Router · React 19.2.4 · Prisma 7.8 · Tailwind 4
Skala: 217 file non-generated / 42.621 baris

---

## Cara Pakai Dokumen Ini

Aturan main, budget baris, dan gate verifikasi **hanya hidup di file ini**. Tiap file fase cuma punya header rujukan 5 baris.

Kalau mengerjakan satu fase, baca:
1. `README.md` (file ini) — aturan + gate
2. File fase yang bersangkutan

Itu ~180 baris, bukan 733.

---

## Progress Tracker

Update kolom status setiap fase selesai. Branch per fase mengikuti tabel di bawah ini; lihat [Lampiran C](./appendix-c-workflow.md) untuk aturan merge.

| Fase | Judul | Branch | Status | Commit |
|---|---|---|---|---|
| [F0](./f00-cleanup-test.md) | Cleanup test tooling | `refactor/f00-cleanup` | ✅ selesai | `361623a` |
| [F1](./f01-next16-proxy.md) | Konvensi Next 16 | `refactor/f01-proxy` | ✅ selesai | `46fbf0b` |
| [F2](./f02-route-groups.md) | Route group + layout per role | `refactor/f02-routes` | ✅ selesai | `9b20dda` |
| [F3](./f03-data-access-layer.md) | Data Access Layer | `refactor/f03-dal` | ✅ selesai | `b15841f` |
| [F4](./f04-server-actions.md) | Server action | `refactor/f04-actions` | ✅ selesai | `ebdcccc` |
| [F5](./f05-ui-foundation.md) | Fondasi UI reusable | `refactor/f05-ui-foundation` | ✅ selesai | `8fd9dea` |
| [F6](./f06-ui-migration.md) | Migrasi ke komponen shared | `refactor/f06-ui-migration` | ✅ selesai | `d32c58e` |
| [F7](./f07-split-client.md) | Pecah mega client component | `refactor/f07-split-client` | ✅ selesai | `f2e1485` |
| [F8](./f08-loading-error.md) | Loading / error / not-found | `refactor/f08-loading-error` | ✅ selesai | `6f7ffb7` |
| [F9](./f09-lint-gate.md) | Gate kualitas kode | `refactor/f09-lint-gate` | ✅ selesai | `598fabf` |
| [F10](./f10-testing.md) | Test | `refactor/f10-testing` | ⬜ belum | — |
| [F11](./f11-performance.md) | Performa | `refactor/f11-performance` | ✅ selesai | `372a4a5` |
| [F12](./f12-docs-adr.md) | Docs, ADR, cleanup | `refactor/f12-docs` | ⬜ belum | — |

Lampiran:
- [A — Bukti Audit](./appendix-a-audit.md)
- [B — Referensi Docs Next.js](./appendix-b-nextjs-docs.md)
- [C — Workflow branching & merge](./appendix-c-workflow.md)

---

## Keputusan Terkunci

| # | Keputusan | Status |
|---|---|---|
| 1 | Playwright + `tests/*.spec.ts` **dihapus** (26 error tsc, dependency tidak pernah ada) | final |
| 2 | `allowedOrigins` → `process.env.ALLOWED_ORIGINS` | final |
| 3 | `claimAlphaAsWfhCheckIn` = **perilaku final**, wajib ditest | final |
| 4 | Dead code `/settings` (3 item, verified 0 referensi) → hapus | final |
| 5 | Label: `Sick Leave`, `Annual Leave`, warna seragam | final |
| 6 | `cacheComponents: true` → **ditolak** (semua route per-user) | final |
| 7 | Zod → **ditolak**, pakai helper hand-rolled | final |
| 8 | `noUncheckedIndexedAccess` → ditunda ke fase terpisah | final |
| 9 | `public/robots.txt` → `User-agent: *` + `Disallow: /` (app full-authed; konteks spike FDT, lihat [F11](./f11-performance.md) §5) | final |
| 10 | `useActionState` + `{ ok, code, fieldErrors }` selektif untuk form yang direfactor/butuh field error; form `redirect` stabil dipertahankan | final |
| 11 | `ui/popover.tsx` kembali ke primitif resmi `@base-ui/react/popover` + migrasi `asChild` → `render` prop | final |
| 12 | Aturan `shadcn` (`semantic tokens`, `data-icon`, `flex gap-*`, `next/link`) diterapkan pada `components/shared/` dan file yang disentuh F6–F7 | final |
| 13 | `proxy.ts` matcher mencakup semua 12 prefix dashboard (termasuk `/settings`, `/calendar`, `/piket`, `/notifications`, `/checkout`, `/payslip`) | final |
| 14 | `getCurrentUser()` dibungkus `React.cache()`; polling notif F11 tanpa dependency `swr` | final |

## Non-Goals

- Tidak ada perubahan fitur baru
- Tidak ada upgrade dependency major
- Tidak ada perubahan skema Prisma
- Tidak ada restyling desain, kecuali konsistensi badge yang sudah disetujui

---

## Aturan Main

### Budget Baris

| Path | Maks |
|---|---|
| `app/**/page.tsx` | 120 |
| `app/**/layout.tsx` | 80 |
| `app/**/actions.ts` | 150 |
| `app/**/*-client.tsx` | 250 |
| `app/**/_components/*.tsx` | 200 |
| `app/api/**/route.ts` | 150 |
| `data/**/*.ts` | 200 |
| `lib/**/*.ts` | 150 |
| `lib/labels.ts` | 150 |
| `lib/dates.ts` | 60 |
| `lib/attendance-messages.ts` | 80 |
| `components/shared/**` | 120 |
| `components/*.tsx` | 200 |
| `components/ui/**` | 400 (vendored shadcn, jangan disentuh) |
| `proxy.ts` | 80 |

Enforcement: `scripts/check-file-size.mjs` + `scripts/file-size-allowlist.json` (burn-down, bukan grandfathered permanen).

### Gate Verifikasi

Dijalankan di akhir **setiap** fase:

```
npm run verify
  = tsc --noEmit
 && eslint src --max-warnings=0
 && vitest run
 && next build
 && node scripts/check-file-size.mjs
```

Plus manual:
- `npm run dev` → MCP `next-devtools` `nextjs_index` → cek runtime error
- [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md) untuk alur yang tersentuh fase

### Aturan Mutasi

- Satu fase = satu *ownership boundary*. Tidak boleh campur pindah file + ubah perilaku.
- Tiap fase harus **buildable**. Kalau tidak, fase belum selesai.
- Tidak menambah dependency kecuali disebut eksplisit di fase.

### Branching Model

```
main            ← release/stable
 └── development  ← integration branch (feature branch F0–F12 merge ke sini)
     ├── refactor/f00-cleanup
     ├── refactor/f01-proxy
     ├── refactor/f02-routes
     ├── refactor/f03-dal
     ├── refactor/f04-actions
     ├── refactor/f05-ui-foundation
     ├── refactor/f06-ui-migration
     ├── refactor/f07-split-client
     ├── refactor/f08-loading-error
     ├── refactor/f09-lint-gate
     ├── refactor/f10-testing
     ├── refactor/f11-performance
     └── refactor/f12-docs
```

**Aturan:**
- Tiap fase punya *own branch* sesuai konteks. **Tidak pakai satu branch untuk semua.**
- Feature branch di-merge ke `development` (bukan langsung ke `main`).
- `development` di-deploy sebagai staging; `main` hanya untuk release.
- 1 fase = 1–3 commit. **Tidak push tanpa konfirmasi.**

Format commit: `refactor(<scope>): <isi>` (contoh: `refactor(f01): rename middleware.ts → proxy.ts`)

---

## Target Struktur

```
src/
  proxy.ts                          ← F1
  app/
    (auth)/  login  register  forgot-password  reset-password
    (dashboard)/
      layout.tsx                    requireUser + DashboardShell
      loading.tsx  error.tsx  not-found.tsx
      member/      layout.tsx  _components/
      admin/       layout.tsx  _components/
      super-admin/ layout.tsx  _components/
      settings/  calendar/  piket/  roles/  schedules/
      laporan-presensi/  notifications/  payslip/
    global-error.tsx
    api/cron/{reminders,attendance-alpha,auto-checkout,intern-offboarding}
  data/                             12 file, server-only
  lib/                              pure logic
  components/
    shared/                         22 komponen
    ui/                             shadcn vendored
```

---

## Dependency Graph

```
F0  cleanup Playwright + gate hijau                 → refactor/f00-cleanup
 └ F1  proxy.ts + ALLOWED_ORIGINS                   → refactor/f01-proxy
    └ F2  route group + layout per role             → refactor/f02-routes
        ├ F3  DAL (+ claimAlphaAsWfhCheckIn)         → refactor/f03-dal
        │   └ F4  split actions + dedup path         → refactor/f04-actions
        │       └ F10 test                           → refactor/f10-testing
        ├ F5  fondasi UI reusable                    → refactor/f05-ui-foundation
        │   ├ F6  migrasi UI                         → refactor/f06-ui-migration
        │   │   └ F7  pecah mega client              → refactor/f07-split-client
        │   │       └ F9  lint gate                  → refactor/f09-lint-gate
        │   │           └ F11 perf                   → refactor/f11-performance
        │   │               └ F12 docs               → refactor/f12-docs
        └ F8  loading/error/not-found                → refactor/f08-loading-error  (butuh F2 + F5)
```

Semua feature branch di-merge ke `development`, bukan langsung ke `main`. Lihat [Lampiran C](./appendix-c-workflow.md).

**Bisa paralel:** F3 ↔ F5, F4 ↔ F6.

---

## Definition of Done

Target di akhir F12:

| Metrik | Sekarang | Target |
|---|---|---|
| `next build` | **gagal** | sukses |
| Deprecation warning | 1 | 0 |
| `tsc --noEmit` | 26 error | 0 |
| `eslint` | 42 masalah | 0 |
| `prisma.*` di `page.tsx` | 115 | **0** |
| `revalidatePath` hardcoded | 151 | 0 (helper bernama) |
| File > 700 baris | 8 | 0 |
| File > budget | ? | 0 (allowlist kosong) |
| `error.tsx` / `loading.tsx` | 0 | per-segmen |
| Route group | 0 | 2 |
| Label map divergen | 10 | 1 (`lib/labels.ts`) |
| Test | 55 | ≥ 120 |
| Coverage `lib` + `data` | parsial | ≥ 80% |
