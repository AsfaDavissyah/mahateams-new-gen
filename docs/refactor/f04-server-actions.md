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

Self-path → `refresh()` dari `next/cache`, bukan `revalidatePath` (docs `07-mutating-data.md` § Refresh data). Semua `revalidatePath` (termasuk `member/presensi/*`) dipusatkan di `src/lib/revalidate.ts`.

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

### 7. Form pakai `useActionState` (selektif)

Return shape: `{ ok: boolean, code?: string, fieldErrors?: Record<string, string> }`.
Terapkan selektif untuk form yang sedang direfactor atau butuh field-level error. Pertahankan form `redirect` untuk sukses yang sudah stabil — itu mendukung progressive enhancement.

### 8. Hasil action besar → balikin field yang dikonsumsi saja (rule `server-serialization`)

**Konteks bandwidth:** spike Fast Data Transfer Vercel (2,1 GB Agu → 4,9 GB Okt → 10 GB Nov 2026) dengan user DB tetap. Payload action yang dikonsumsi client untuk month-switching adalah salah satu penggali transfer.

Action read seperti `fetchMonthlyAttendanceAction` dan `fetchPersonalWorkCalendarMonthAction` jangan balikin record Prisma mentah — map dulu ke field yang benar-benar dipakai client di sisi server, sebelum di-serialize:

- Riwayat presensi: cukup status/workMode/jam — bukan seluruh row + relasi.
- Kalender bulanan: cukup tanggal + workMode + note (lihat pola `scheduleByDateMap` di `admin/page.tsx:59`).

Ukur RSC payload `/admin` & `/member` sebelum/sesudah (Network tab, response payload RSC). Tanpa pengukuran, jangan klaim hemat.

### 9. Parallelize sisa sequential awaits (rule `async-parallel`)

Audit des 2026: `Promise.all` sudah dipakai di hampir semua dashboard page (admin, member, calendar, roles, requests). Sisa yang masih sequential:

- `login/page.tsx` (line 61+): `getTodayAttendanceSummary` → `getStudioPolicyForCheckout` → `getTodayPersonalSchedule` — cek satu-satu mana yang independen, parallel-kan yang bisa.
- `piket/page.tsx`: `getActiveStudios` → `getPicketMembers` punya dependency beneran (`studios[0]`), biarkan.

Kalau ragu apakah ada dependency, lihat argumen pemanggilan: kalau argumen query kedua bukan hasil query pertama, itu kandidat `Promise.all`.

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
