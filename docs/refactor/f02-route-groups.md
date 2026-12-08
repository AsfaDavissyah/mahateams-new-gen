# F2 — Route group + layout per role

> **Fase F2** · Prasyarat: [F1](./f01-next16-proxy.md) · Memblokir: F3, F5, F8
> Budget: `layout.tsx` ≤ 80 · `page.tsx` ≤ 120 · Exit: matrix 3 role × 6 route lulus
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `02-project-structure.md` (route groups, private folder), `03-layouts-and-pages.md`, `05-server-and-client-components.md`.

**Kenapa:** `DashboardShell` di-import **26×**, `requireRole`/`getCurrentUser` dipanggil di **26 page**. Ini duplikasi terbesar di codebase.

Kondisi sekarang: 0 route group, 1 layout (root saja), tiap page bungkus shell sendiri.

---

## Kerja

1. `(auth)/` ← `login`, `register`, `forgot-password`, `reset-password`.

2. `(dashboard)/` ← sisanya. **URL tidak berubah** — route group transparan.

3. `(dashboard)/layout.tsx`:
   - `requireUser()` sekali
   - `<DashboardShell user={user}>`
   - Hapus prop `currentPath`, `badge`, `title`, `description`; breadcrumb ambil dari `usePathname()` di client component dan tiap page merender `<PageHeader>` sendiri

4. Sub-layout role:

```
member/layout.tsx       requireAnyRole(["MEMBER","ADMIN"])
admin/layout.tsx        requireAnyRole(["ADMIN","SUPER_ADMIN"])
super-admin/layout.tsx  requireRole("SUPER_ADMIN")
```

5. Hapus 26 pemanggilan `requireRole`/`getCurrentUser` + wrapper `DashboardShell` dari page.

6. Pindah komponen privat → `_components/` per segmen.

---

## WIP Terabsorpsi

`member/mood/page.tsx` mengubah redirect `"/member/presensi"` → `getDashboardPath(role)`.

Setelah F2, guard ini ditangani `member/layout.tsx`, bukan redirect manual di page. Efeknya tetap terjaga: ADMIN yang membuka `/member/mood` tidak dilempar ke `/member/presensi`, tapi lewat mekanisme yang benar.

---

## Verifikasi

Matrix manual — 3 role × 6 route (`/member`, `/admin`, `/super-admin`, `/roles`, `/schedules`, `/laporan-presensi`):

| Role | Akses sendiri | Akses role lain |
|---|---|---|
| MEMBER | tampil | redirect ke dashboard-nya |
| ADMIN | tampil | redirect |
| SUPER_ADMIN | tampil | — |

Plus: breadcrumb benar di tiap segmen, `npm run verify` hijau.

---

## Risiko & Mitigasi

`DashboardShell` nge-fetch notifikasi (`prisma.notification.findMany` + `count`). Di layout, dia **tidak re-render tiap navigasi** → badge notif bisa stale.

**Mitigasi:** action notifikasi tetap `revalidatePath("/notifications")` — itu ikut me-render ulang layout. Kalau masih stale, opsi terakhir: jadikan client component + polling di [F11](./f11-performance.md).

Jangan selesaikan F2 dengan badge notif yang jelas rusak — kalau ragu, ukur dulu sebelum lanjut.
