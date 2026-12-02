# F11 — Performa

> **Fase F11** · Prasyarat: [F9](./f09-lint-gate.md) + [F10](./f10-testing.md) · Memblokir: F12
> Budget: — · Exit: nol `revalidatePath` hardcoded, `verify` hijau
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `09-revalidating.md`, `02-guides/prefetching.md`, `12-images.md`.

Ini fase **konservatif**. Tujuannya membersihkan sisa, bukan mengejar optimasi spekulatif.

---

## Kerja

### 1. Sisa `revalidatePath` lintas-route

Evaluasi apakah perlu `revalidateTag`. **Belum** perlu `use cache` — itu baru relevan kalau `cacheComponents` diaktifkan, dan itu ditolak.

### 2. Hapus `export const dynamic = "force-dynamic"` redundan

20 file memakainya padahal sudah memanggil `cookies()` (via `requireUser`/`getCurrentUser`) — route sudah otomatis dynamic.

**Cosmetic, opsional.** Kalau ragu, biarkan. Tidak ada manfaat performa nyata dari menghapusnya, hanya mengurangi noise.

### 3. `next/image` untuk QR card & lampiran

`sharp` sudah terpasang. Evaluasi apakah feasible tanpa mengubah alur base64 di DB.

Kalau harus mengubah skema penyimpanan lampiran, **jangan** — itu di luar scope refactor.

### 4. Notifikasi di layout

Kalau badge notif stale setelah [F2](./f02-route-groups.md) masih jadi masalah nyata, jadikan client component + polling.

Ukur dulu. Jangan bikin polling hanya karena khawatir.

---

## Yang Ditolak

**`cacheComponents: true`** — semua route per-user dan presensi berubah tiap menit. Caching di sini = sumber bug "kok presensi tadi tidak muncul" yang susah dilacak.

Kalau nanti mau, itu project terpisah dengan analisis staleness sendiri.

---

## Verifikasi

```
grep -rn "revalidatePath(\"" src/app   → 0 (semua lewat helper)
npm run verify                         → hijau
```

Plus ukur waktu muat 5 halaman utama sebelum/sesudah. Kalau tidak ada perbaikan terukur, jangan pertahankan perubahannya.
