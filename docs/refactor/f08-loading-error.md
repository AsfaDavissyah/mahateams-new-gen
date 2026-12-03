# F8 — Loading / error / not-found

> **Fase F8** · Prasyarat: [F2](./f02-route-groups.md) + [F5](./f05-ui-foundation.md) · Memblokir: F9
> Budget: 60 baris/file · Exit: error boundary & skeleton berfungsi
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `10-error-handling.md`, `02-guides/streaming.md`.

**Kenapa:** **nol** `error.tsx` / `loading.tsx` / `not-found.tsx` di seluruh project. Kalau DB timeout atau query gagal, user melihat error page default Next.js — tanpa navigasi, tanpa jalan kembali.

Docs: komponen dirender berurutan `layout → template → error → loading → not-found → page`, dan tiap segmen mewarisi boundary dari parent.

---

## Kerja

### 1. File konvensi dasar

```
app/global-error.tsx              root, tangkap error di root layout
(dashboard)/error.tsx             error boundary utama (client component)
(dashboard)/not-found.tsx         404 dalam shell dashboard
(dashboard)/loading.tsx           skeleton default
```

### 2. Per-segmen `loading.tsx` untuk route berat

```
laporan-presensi/loading.tsx
super-admin/loading.tsx
schedules/loading.tsx
```

### 3. `<Suspense>` di sekitar blok lambat

Daily signals, chart dashboard — **bukan** seluruh page. Boundary yang salah tempat bisa memblokir navigasi client-side.

Catatan audit des 2026: **nol** `<Suspense>` di seluruh `src/app` saat audit. Dashboard admin/member nunggu query paling lambat sebelum render apa pun — shell + stat cards bisa langsung muncul kalau widget lambat (trend chart, audit log table) dibungkus Suspense (rule `async-suspense-boundaries`). Streaming juga membagi RSC payload jadi bagian yang mengalir, bukan satu response besar (relevan dengan spike Fast Data Transfer — lihat [F5.5](./f05-ui-foundation.md)).

### 4. Pakai komponen dari F5

`components/shared/feedback/page-skeleton` dan `error-state` dipakai di sini.

---

## Verifikasi

- Paksa `throw` sementara di salah satu fungsi DAL → error boundary muncul, bukan crash
- Throttle network (DevTools) → skeleton kelihatan sebelum data datang
- Buka route tidak ada → `not-found` dalam shell, bukan halaman putih
- `npm run verify` hijau
