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

### 5. Robots.txt & bot traffic

**Konteks bandwidth:** spike Fast Data Transfer (2,1 GB Agu → 4,9 GB Okt → 10 GB Nov 2026) dengan user DB tetap, tanpa perubahan kode, dan pola spike November yang mendadak — cocok dengan pola bot, bukan usage organik. Project **tidak punya `robots.txt`** saat audit.

- Tambah `public/robots.txt`: `User-agent: *` + `Disallow: /`. App full-authed, tidak ada yang perlu di-index.
- Bot tidak men-cache JS chunks (beda dengan user browser) → tiap bot visit = full asset fetch + HTML redirect `/login` → FDT naik tanpa nambah user.
- Keputusan terkunci #9.

### 6. Interval polling notifikasi

`notification-bell-client.tsx:37` poll `getUnreadCountAction` tiap **30 detik** — ±1.500 request/user/hari kerja. Kena CDN Requests + Function Invocations (bukan FDT besar, response-nya cuma angka), tapi penggali kuota saat user aktif naik.

Gabungkan dengan keputusan §4: ukur dulu, lalu tentukan —
- interval dinaikkan ke 2–5 menit + pause saat tab hidden, dan
- refresh on `visibilitychange`/focus (rule `client-event-listeners`), tanpa menambah dependency `swr` (sesuai Non-Goals `README.md`).

### 7. Cache QR card per qrUid (rule `server-hoist-static-io`, `js-cache-function-results`)

Route `/member/qr-card` menempel font Geist base64 (**168 KB**, `lib/fonts/geist-base64.ts`) ke tiap response SVG/PNG. `GEIST_FONT_BASE64` sudah module-level (hoisted, bagus), tapi hasil render bisa di-cache per qrUid supaya font itu tidak di-serialize ulang di setiap response.

Evaluasi juga response header `Cache-Control` untuk endpoint ini — konten berubah hanya saat credential di-rotate.

### 8. `React.cache()` untuk dedup per-request

`getCurrentUser()` di `src/lib/auth.ts` **wajib** dibungkus `cache()` dari `react` karena dipanggil berulang per request di `(dashboard)/layout.tsx`, sub-layout role, dan `page.tsx`. Untuk fungsi DAL lain, tambahkan `cache()` hanya saat terbukti dipanggil lebih dari 1× per request.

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
