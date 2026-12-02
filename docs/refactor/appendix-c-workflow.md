# Lampiran C — Workflow Branching & Merge

> Bagian dari [Rencana Refactor](./README.md).

---

## Struktur Branch

```
main                        ← release/stable (prod)
 └── development             ← integration branch (staging)
     ├── refactor/f00-cleanup
     ├── refactor/f01-proxy
     ├── refactor/f02-routes
     ├── refactor/f03-dal
     ├── refactor/f04-actions
     ├── refactor/f05-ui-foundation
     ├── refactor/f06-ui-migration
     ├── refactor/f07-split-client
     ├── refactor/f08-loading-error
     ├── refactor/f09-lint-gate
     ├── refactor/f10-testing
     ├── refactor/f11-performance
     └── refactor/f12-docs
```

### Aturan Naming

| Pola | Contoh | Kapan dipakai |
|---|---|---|
| `refactor/fXX-nama` | `refactor/f03-dal` | Tiap fase punya branch sendiri |
| `development` | — | Integration branch, semua feature di-merge ke sini |
| `main` | — | Release-only, tidak boleh commit langsung |

**Tidak ada single feature branch untuk seluruh refactor.** Kalau mau gabung dua fase berdekatan dalam satu PR, buat branch baru: `feat/dal-actions` (F3 + F4), tapi tetap di-merge ke `development`.

---

## Alur Kerja per Fase

```
development          ← pull/rebase sebelum mulai fase baru
   ↓ checkout -b
refactor/f0X-nama    ← kerja, verify tiap commit
   ↓ commit (refactor(fXX): ...)
   ↓ (opsional) push remote --dry-run untuk review
   ↓ pull request → merge ke development
```

### Checklist sebelum merge ke `development`

1. `npm run verify` hijau
2. Manual testing di [`docs/MANUAL_TESTING.md`](../MANUAL_TESTING.md)
3. Tidak ada file > budget yang terlewat
4. Commit message sesuai konvensi

---

## Alur dari `development` ke `main`

```
development
   ↓ smoke test + manual QA full flow
   ↓ tag v1.x.x
   ↓ merge ke main (fast-forward bila aman)
   ↓ deploy prod
```

**Tidak ada hotfix langsung ke main tanpa backport ke development.**

---

## Paralelisme

Fase yang bisa berjalan paralel (bergabung di akhir phase chain):

| Gabungan | Branch contoh |
|---|---|
| F3 + F4 | `feat/dal-actions` |
| F5 + F6 + F7 | `feat/ui-foundation` (atau split 3 branch) |
| F9 + F11 + F12 | `feat/gate-cleanup` |

Paralel ≠ concurrent dalam satu PR. Tiap cabang tetap branch sendiri; gabung manual kalau butuh.

---

## Reset / Abort

Kalo fase gagal total (bukan revert satu commit):

```bash
# Hapus branch lokal + remote
git branch -D refactor/f0X-nama
gh pr close <pr-number> --delete-branch

# Reset development ke terakhir yang green
git reset --hard <sha-last-green-development>
```

`main` tidak pernah di-reset — jika perlu rollback, buat commit revert atau tag ulang.

---

## Ringkasan Quick-Reference

| Tugas | Perintah |
|---|---|
| Mulai fase baru | `git checkout development && git pull && git checkout -b refactor/fXX-nama` |
| Verify lokal | `npm run verify` |
| Commit | `git commit -m "refactor(fXX): <isi>"` |
| Push untuk review | `git push -u origin refactor/fXX-nama` (setelah konfirmasi lo) |
| Create PR ke dev | `gh pr create --base development --title "refactor(fXX): ..." --body-file .github/PULL_REQUEST_TEMPLATE/fXX.md` |
| Abandon phase | lihat section *Reset / Abort* di atas |
