# F1 — Konvensi Next 16

> **Fase F1** · Prasyarat: [F0](./f00-cleanup-test.md) · Memblokir: F2
> Budget: `proxy.ts` ≤ 80 · `lib/proxy/routes.ts` ≤ 60 · Exit: nol deprecation warning
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`, `03-api-reference/05-config/01-next-config-js/serverActions.md`.

**Kenapa:** build mencetak `The "middleware" file convention is deprecated`. Ini satu-satunya perubahan yang **dipaksa** framework — bukan preferensi.

Docs Next 16: *"Starting with Next.js 16, Middleware is now called Proxy to better reflect its purpose. The functionality remains the same."*

---

## Kerja

1. `src/middleware.ts` → `src/proxy.ts`, export `proxy` (bukan `middleware`). Matcher tetap.

2. Pecah logic → `src/lib/proxy/routes.ts`:

```ts
export const PROTECTED_PREFIXES = [
  "/member", "/admin", "/super-admin",
  "/roles", "/schedules", "/laporan-presensi",
  "/settings", "/calendar", "/piket",
  "/notifications", "/checkout", "/payslip",
];

export function isProtectedPath(pathname: string): boolean;
export function isSessionShapeValid(raw: string | undefined): boolean;
```

`proxy.ts` tinggal jadi orkestrasi tipis: ambil cookie → validasi bentuk → redirect atau lanjut.

3. `next.config.ts` — `allowedOrigins` dari env:

```ts
serverActions: {
  bodySizeLimit: "5mb",
  allowedOrigins:
    process.env.ALLOWED_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [],
}
```

4. `.env.example` + tabel env di [`docs/PROJECT_CONTEXT.md`](../PROJECT_CONTEXT.md): tambah `ALLOWED_ORIGINS`.

5. `payslip/[id]/page.tsx:18` — hapus hack `params: Promise<{id}> | {id}` → `Promise<{id}>` murni.

6. `notifications/page.tsx`:
   - 3 inline `"use server"` (line 27, 33, 38) → pindah ke `./actions.ts`
   - `getCurrentUser()` + `redirect("/login")` → `requireUser()`

7. Hapus direktori kosong `app/admin/request/`, `app/member/request/`.

---

## Verifikasi

```
npm run build        → nol deprecation warning
npm run verify       → hijau
```

Manual:
- Login → akses `/member` tanpa cookie → tetap redirect ke `/login`
- Submit form dari `*.devtunnels.ms` atau IP LAN → **masih jalan**

---

## Peringatan

`ALLOWED_ORIGINS` **harus** di-set di Vercel sebelum deploy.

Kalau kosong, Server Action dari tunnel diblok CSRF check. Gejalanya membingungkan: form diam tanpa error jelas, karena request ditolak sebelum sampai ke action.
