# Refactor Baseline — Diukur Saat F0

> Snapshot kondisi repo saat mulai refactor. Dokumen acuan: [`docs/refactor/README.md`](./refactor/README.md).
> Tanggal ukur: 2026-12-02 · HEAD: `c88a96e` (feat laporan-presensi date-range picker)

---

## Build & Typecheck

| Check | Hasil |
|---|---|
| `npx tsc --noEmit` | **0 error** ✅ (setelah Playwright dihapus; sebelumnya 26) |
| `npm run build` | **sukses** ✅ |
| Deprecation warning saat build | 1 — `middleware` → `proxy` (dikerjakan di [F1](./refactor/f01-next-proxy.md)) |
| `npm test` (vitest) | **55 test lulus** (6 file di `tests/unit/`) |
| `npx eslint src` | 42 masalah (13 error, 29 warning) — dikerjakan di [F9](./refactor/f09-lint-gate.md) |

## File-size Budget

| Check | Hasil |
|---|---|
| `node scripts/check-file-size.mjs` | 71 file over budget (allowlist), 172 dalam budget ✅ |
| Allowlist | `scripts/file-size-allowlist.json` — burn-down, harus menyusut tiap fase |

### File over budget terbesar (target F5–F7)

| Baris | Budget | File |
|---|---|---|
| 1296 | 250 | `app/roles/roles-client.tsx` |
| 1280 | 250 | `app/admin/requests/approvals-tabs-client.tsx` |
| 1123 | 250 | `app/admin/admin-dashboard-client.tsx` |
| 1034 | 250 | `app/member/presensi/riwayat/riwayat-presensi-table-client.tsx` |
| 1016 | 120 | `app/member/page.tsx` |
| 906 | 250 | `app/super-admin/studios/studios-client.tsx` |
| 856 | 250 | `app/schedules/schedules-client.tsx` |
| 765 | 250 | `app/laporan-presensi/detail/detail-client.tsx` |
| 723 | 120 | `app/super-admin/page.tsx` |
| 721 | 400 | `components/ui/sidebar.tsx` (vendored, tidak disentuh) |

Detail lengkap: jalankan `node scripts/check-file-size.mjs --report`.

## Arsitektur

| Metrik | Nilai |
|---|---|
| Panggilan `prisma.*` di `page.tsx` | 115 (target F3: 0) |
| `revalidatePath` hardcoded | 151 (target F4: 0, helper bernama) |
| File `"use server"` | 27 |
| Server actions (`export async function`) | 77 |
| File `"use client"` | 90 |
| `error.tsx` / `loading.tsx` / `not-found.tsx` | 0 (target F8: per-segmen) |
| Route group | 0 (target F2: 2) |

## Yang Sudah Dikerjakan F0

- [x] Hapus `playwright.config.ts` + 11 `tests/*.spec.ts` + `playwright-report/` + `test-results/`
- [x] `package.json`: tambah `typecheck`, `verify`, `lint:fix`, `check-file-size`, `db:seed:scenarios`, `db:recalc-balances`
- [x] `scripts/check-file-size.mjs` + `scripts/file-size-allowlist.json`
- [x] `docs/REFACTOR_BASELINE.md` (file ini)

## Definition of Done — Progress

| Metrik | Baseline | Target |
|---|---|---|
| `next build` | sukses ✅ | sukses |
| Deprecation warning | 1 | 0 |
| `tsc --noEmit` | 0 ✅ | 0 |
| `eslint` | 42 | 0 |
| `prisma.*` di `page.tsx` | 115 | 0 |
| `revalidatePath` hardcoded | 151 | 0 |
| File > 700 baris | 8 | 0 |
| File > budget | 71 | 0 (allowlist kosong) |
| `error.tsx` / `loading.tsx` | 0 | per-segmen |
| Route group | 0 | 2 |
| Label map divergen | 10 | 1 |
| Test | 55 | ≥ 120 |
| Coverage `lib` + `data` | parsial | ≥ 80% |
