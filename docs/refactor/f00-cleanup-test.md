# F0 — Cleanup test tooling (BLOCKER)

> **Fase F0** · Prasyarat: — · Memblokir: F1
> Budget: `scripts/**` bebas · Exit: `tsc --noEmit` = 0 error, `next build` sukses
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

File terkait: `playwright.config.ts`, `tests/*.spec.ts`, `vitest.config.mts`, `vitest.setup.ts`, `docs/MANUAL_TESTING.md`.

### Kondisi Sekarang

`next build` **gagal**. 26 error tsc, semuanya dari file Playwright:

```
playwright.config.ts           1 error
tests/*.spec.ts               25 error
tests/unit/**                  0  ← bersih
src/**                         0  ← bersih
```

`@playwright/test` tidak pernah ada di `package.json` → spec-nya memang mati, bukan "belum install". Semua file untracked (`git ls-files tests/` kosong) → hapus = nol risiko history.

Artinya: refactor apa pun tidak bisa diverifikasi selama baseline merah.

---

## Kerja

1. Hapus `playwright.config.ts`, `tests/*.spec.ts` (11 file), `playwright-report/`, `test-results/`.
2. Pertahankan `tests/unit/**` (6 file, 55 test), `vitest.config.mts`, `vitest.setup.ts`.
3. `package.json` scripts:

```json
"typecheck": "tsc --noEmit",
"verify": "npm run typecheck && npm run lint && npm test && npm run build && node scripts/check-file-size.mjs",
"lint:fix": "eslint src --fix",
"db:seed:scenarios": "tsx scripts/seed-scenarios.ts",
"db:recalc-balances": "tsx scripts/recalculate-workday-balances.ts"
```

4. Buat `scripts/check-file-size.mjs` + `scripts/file-size-allowlist.json`.

   Script membaca budget dari tabel di [`README.md`](./README.md) § Budget Baris, memindai `src/`, dan gagal kalau ada file melebihi budget yang tidak terdaftar di allowlist.

5. Catat baseline → `docs/REFACTOR_BASELINE.md`.

**Dependency baru:** nol.

---

## Verifikasi

```
npx tsc --noEmit     → 0 error
npm test             → 55 lulus
npm run build        → sukses
```

---

## Risiko

Menghilangkan satu-satunya regresi otomatis di level UI sebelum refactor besar.

**Mitigasi:**
- [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md) jadi gate **wajib** tiap akhir fase, bukan opsional
- Cakupan vitest dinaikkan di [F10](./f10-testing.md) ke `src/lib/**` + `src/data/**` + `src/lib/authorization.ts`
- `scripts/seed-scenarios.ts` + `scripts/recalculate-workday-balances.ts` naik status jadi tulang punggung QA manual (didaftarkan sebagai npm script di langkah 3)

Kalau nanti mau e2e lagi, itu fase sendiri setelah refactor stabil — bukan sekarang.
