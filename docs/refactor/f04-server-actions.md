# F4 — Server action: validasi + hasil bertipe

> **Fase F4** · Prasyarat: [F3](./f03-data-access-layer.md) · Memblokir: F10
> Budget: `actions.ts` ≤ 150 · `lib/validation` ≤ 100 · `lib/authorization.ts` ≤ 120 · `lib/revalidate.ts` ≤ 120
> Aturan main & gate verifikasi: lihat [`README.md`](./README.md)

---

## Konteks

Docs acuan: `07-mutating-data.md` (`useActionState`, `refresh()`), `02-guides/data-security.md` § Validating client input, § Using a DAL for mutations.

**Kenapa:** **77 action** di 27 file. Semua error lewat `redirect("/x?error=kode")` — tidak ada field-level error, tidak ada tipe hasil. `revalidatePath` **151×** dengan ~20 path hardcoded.

Docs: *"Server Functions are reachable via direct POST requests, not just through your application's UI. Always verify authentication and authorization inside every Server Function."*

---

## Kerja

### 1. `src/lib/validation/` (≤ 100/file)

Helper hand-rolled, **tanpa zod** (keputusan terkunci #7):

```ts
requiredString(value, { min?, max? })
enumOf(value, ALLOWED)
dateString(value)          // validasi format + parse
maxBytes(dataUrl, limit)
```

Cukup untuk kebutuhan nyata: 77 action hanya butuh string/date/enum/required.

### 2. `src/lib/authorization.ts` (≤ 120)

Matriks approval yang sekarang tersebar → satu tempat:

```ts
assertCanReviewRequest(actor, request)
assertCanResetPin(actor, target)
assertCanManageStudio(actor, studioId)
```

### 3. `src/lib/revalidate.ts` (≤ 120)

~20 helper bernama ganti 151 string hardcoded:

```ts
revalidateAttendance()  revalidateSchedules()  revalidateRoles()
revalidateSettings()    revalidatePayslips()   revalidatePickets()
```

Self-path → `refresh()` dari `next/cache`, bukan `revalidatePath` (docs `07-mutating-data.md` § Refresh data).

### 4. Split file action > 150 baris

```
presensi/actions.ts  (690) → check-in.ts | check-out.ts | qr-card.ts | journal.ts
login/actions.ts     (688) → login.ts | qr-login.ts | pin.ts
roles/actions.ts     (544) → create-user.ts | reset-pin.ts | archive.ts
schedules/actions.ts (500) → batch.ts | personal.ts | reset.ts
```

### 5. Dedup `dashboardPath`

WIP membuat **cara ketiga** menghitung dashboard path, padahal `getDashboardPath()` sudah ada di `lib/auth.ts:181`:

```ts
// WIP
const dashboardPath = currentUser.role === "ADMIN" ? "/admin" : "/member";

// jadi
import { getDashboardPath } from "@/lib/auth";
const dashboardPath = getDashboardPath(currentUser.role);
```

### 6. Unifikasi `getMonthRange`

`member/schedules/page.tsx:12` punya versi lokal (nol argumen) yang tumpang tindih dengan `lib/attendance-report.ts:71` (`month: string`). Satukan ke versi lib.

### 7. Form pakai `useActionState`

Return shape: `{ ok: boolean, code?: string, fieldErrors?: Record<string, string> }`.
Pertahankan `redirect` untuk sukses — itu sudah benar dan mendukung progressive enhancement.

---

## Pembagian PR

Pecah jadi **4 PR** — jangan satu:

1. presensi
2. requests / corrections
3. schedules / settings
4. sisanya

---

## Verifikasi

- Unit test tiap validator + matriks otorisasi (detail di [F10](./f10-testing.md))
- Test manual per form: happy path + 3 error path
- `npm run verify` hijau
