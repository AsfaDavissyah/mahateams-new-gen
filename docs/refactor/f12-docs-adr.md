# F12 — Docs, ADR, cleanup

> **Fase F12** · Prasyarat: [F11](./f11-performance.md) · Memblokir: —
> Budget: — · Exit: allowlist kosong, docs sinkron
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Kerja

### 1. Update `docs/PROJECT_CONTEXT.md`

Sesuaikan dengan struktur baru: route group, layout per role, `src/data/`, `proxy.ts`, komponen shared, `ALLOWED_ORIGINS`.

### 2. Buat `docs/adr/`

| ADR | Isi |
|---|---|
| ADR-001 | `middleware` → `proxy` (Next 16) |
| ADR-002 | Route group + layout per role, bukan guard per page |
| ADR-003 | Data Access Layer + larangan `@/lib/prisma` di `app/` |
| ADR-004 | Validasi hand-rolled, tanpa zod |
| ADR-005 | Tolak `cacheComponents` |
| ADR-006 | `claimAlphaAsWfhCheckIn` sebagai perilaku final |
| ADR-007 | Hapus Playwright, QA manual + vitest sebagai ganti |

### 3. Hapus dead code

Verified **0 referensi** sebelum fase ini dimulai:

```
src/app/settings/geofence-settings-client.tsx     tidak di-import siapa pun
updateStudioGeofenceAction                        settings/actions.ts:269
updateMaxCorrectionDaysAction                     settings/actions.ts:386
```

`updateStudioGeofenceAction` hanya dipanggil `geofence-settings-client.tsx:108` — jadi dua-duanya mati bersamaan. Geofence yang sebenarnya diatur di `/super-admin/studios`.

### 4. Burn-down `scripts/file-size-allowlist.json`

Target: **kosong**. Setiap file legacy yang masih over-budget harus menyusut tiap fase, bukan grandfathered permanen.

### 5. Tutup dokumentasi QA

- [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md) → QA resmi
- `docs/REFACTOR_BASELINE.md` → jejak metrik sebelum/sesudah

---

## Verifikasi

```
node scripts/check-file-size.mjs   → allowlist kosong, 0 pelanggaran
npm run verify                     → hijau
```

Cek [`README.md`](./README.md) § Definition of Done — semua 13 metrik terpenuhi.
