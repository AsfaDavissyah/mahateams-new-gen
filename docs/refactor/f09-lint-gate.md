# F9 — Gate kualitas kode

> **Fase F9** · Prasyarat: [F7](./f07-split-client.md) · Memblokir: F11
> Budget: — · Exit: `eslint src --max-warnings=0` exit 0
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

File terkait: `eslint.config.mjs` (flat config, `nextVitals` + `nextTs`).

### Kondisi Sekarang

**42 masalah** (13 error, 29 warning):

```
28  @typescript-eslint/no-unused-vars
 5  @typescript-eslint/no-explicit-any
 3  react-hooks/set-state-in-effect
 3  react-hooks/immutability
 1  react/no-unescaped-entities
 1  react-hooks/preserve-manual-memoization
 1  react-hooks/exhaustive-deps
```

Distribusi per file:

| Masalah | File |
|---|---|
| 10 | `schedules/schedules-client.tsx` |
| 8 | `admin/admin-dashboard-client.tsx` |
| 7 | `components/ui/popover.tsx` |
| 4 | `super-admin/placements/actions.ts` |
| 3 | `member/presensi/riwayat/riwayat-presensi-table-client.tsx` |
| 2 | `member/page.tsx`, `personal-work-calendar-client.tsx`, `ui/calendar-presets.tsx` |
| 1 | 5 file lain |

Catatan: `ui/calendar-presets.tsx` adalah kode lokal yang perlu migrasi ke `render` prop, sedangkan `ui/popover.tsx` dikembalikan ke primitif resmi shadcn `@base-ui/react/popover` (tidak mempertahankan custom `asChild` wrapper) sehingga 7 temuan ESLint-nya hilang tanpa perlu ADR khusus.

---

## Kerja

### 1. Beresin 42 → 0

Mayoritas `no-unused-vars` — hapus import/variabel yatim. Ini juga sisa dari pemecahan file di F7.

### 2. Rule baru — jaga batas DAL

```js
"no-restricted-imports": ["error", {
  paths: [{
    name: "@/lib/prisma",
    message: "Akses DB hanya lewat src/data/**",
  }],
}]
```

`overrides` untuk:
- `src/data/**`
- `src/app/api/cron/**`

Tanpa rule ini, F3 bisa bocor lagi tanpa ada yang sadar.

### 3. Yang **tidak** dilakukan di fase ini

`noUncheckedIndexedAccess` → **ditunda** (keputusan terkunci #8). Mengaktifkannya sekarang memunculkan ratusan error baru dan menenggelamkan 42 masalah yang sudah ada. Kalau mau, itu fase terpisah setelah refactor stabil.

---

## Verifikasi

```
npx eslint src --max-warnings=0   → exit 0
npm run verify                    → hijau
```
