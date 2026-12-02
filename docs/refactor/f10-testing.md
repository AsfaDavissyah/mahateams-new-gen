# F10 — Test

> **Fase F10** · Prasyarat: [F3](./f03-data-access-layer.md) + [F4](./f04-server-actions.md) · Memblokir: F11
> Budget: — · Exit: coverage `lib` + `data` ≥ 80%
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `02-guides/testing/`. Harness sudah ada: `vitest.config.mts` + `vitest.setup.ts` + `tests/unit/**` (6 file, 55 test lulus).

`vitest.setup.ts` hanya mengisi `DATABASE_URL` dummy supaya guard di `src/lib/prisma.ts` tidak throw saat import. Unit test **tidak pernah** konek DB.

---

## Kerja

### 1. Perluas cakupan vitest

```
src/data/**              mock prisma
src/lib/validation/**    validator
src/lib/authorization.ts matriks approval   ← paling penting
src/lib/labels.ts        label konsisten
src/lib/dates.ts         timezone
```

`src/lib/authorization.ts` paling penting: di sana aturan approval yang sekarang tersebar di `admin/requests/actions.ts`, `roles/actions.ts`, dan lain-lain dipusatkan. Kalau matriks ini salah, ADMIN bisa mereview pengajuan SUPER_ADMIN.

### 2. Test wajib — `claimAlphaAsWfhCheckIn`

Perilaku final dari WIP (`member/presensi/actions.ts`). Tiga kasus:

```
refund +1 saat absenceBalanceApplied: true
tidak refund saat absenceBalanceApplied: false
idempotent saat dipanggil 2×     ← cegah dobel refund
```

Kasus ketiga yang paling gampang terlewat dan paling mahal kalau salah — `workDayBalance` bisa naik tanpa batas.

### 3. Gate manual

Jalankan [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md) bagian yang tersentuh fase sebelumnya. Tandai `[x]` lulus / `[!]` gagal.

Ini **pengganti** e2e otomatis yang dihapus di [F0](./f00-cleanup-test.md) — bukan opsional.

---

## Verifikasi

```
npm test                                   → semua lulus
npx vitest run --coverage                  → lib + data ≥ 80%
npm run verify                             → hijau
```

Checklist manual lengkap, nol `[!]` yang belum ditangani.
