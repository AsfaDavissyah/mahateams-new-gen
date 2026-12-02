# Lampiran B — Referensi Docs Next.js

> Bagian dari [Rencana Refactor](./README.md). Semua klaim arsitektur merujuk dokumentasi **lokal** di `node_modules/next/dist/docs/` untuk Next.js **16.2.9** — bukan dari ingatan model.

---

## Tabel Rujukan

| Topik | File | Dipakai di |
|---|---|---|
| Project structure, route group, private folder, colocation | `01-app/01-getting-started/02-project-structure.md` | F2 |
| Layouts & pages, component hierarchy | `01-app/01-getting-started/03-layouts-and-pages.md` | F2 |
| Server & client components | `01-app/01-getting-started/05-server-and-client-components.md` | F2, F5, F7 |
| Mutating data, `useActionState`, `refresh()` | `01-app/01-getting-started/07-mutating-data.md` | F4 |
| Caching (Cache Components) | `01-app/01-getting-started/08-caching.md` | F11 (ditolak) |
| Revalidating | `01-app/01-getting-started/09-revalidating.md` | F4, F11 |
| Error handling | `01-app/01-getting-started/10-error-handling.md` | F8 |
| Images | `01-app/01-getting-started/12-images.md` | F11 |
| Proxy (ex-middleware) | `01-app/01-getting-started/16-proxy.md` | F1 |
| Data Access Layer, validasi, otorisasi, tainting | `01-app/02-guides/data-security.md` | F3, F4 |
| Streaming & Suspense | `01-app/02-guides/streaming.md` | F8 |
| Lazy loading | `01-app/02-guides/lazy-loading.md` | F7 |
| Prefetching | `01-app/02-guides/prefetching.md` | F11 |
| Testing | `01-app/02-guides/testing/` | F10 |
| `serverActions` config (`bodySizeLimit`, `allowedOrigins`) | `01-app/03-api-reference/05-config/01-next-config-js/serverActions.md` | F1 |

---

## Kutipan yang Menjadi Dasar Keputusan

**Proxy — F1**

> Starting with Next.js 16, Middleware is now called Proxy to better reflect its purpose. The functionality remains the same.

**Server Action security — F4**

> Server Functions are reachable via direct POST requests, not just through your application's UI. Always verify authentication and authorization inside every Server Function.

**Data Access Layer — F3**

> A Data Access Layer should: Only run on the server. Perform authorization checks. Return safe, minimal Data Transfer Objects (DTOs).
>
> Secret keys should be stored in environment variables, but only the Data Access Layer should access `process.env`.

**Route group & colocation — F2**

> Organize code without changing URLs with route groups `(group)`, and colocate non-routable files with private folders `_folder`.
>
> Private folders can be useful for: separating UI logic from routing logic; consistently organizing internal files; avoiding potential naming conflicts with future Next.js file conventions.

**Component hierarchy — F2, F8**

> `layout` → `template` → `error` → `loading` → `not-found` → `page` or nested `layout`
>
> The components are rendered recursively in nested routes, meaning the components of a route segment will be nested **inside** the components of its parent segment.

**Suspense placement — F8**

> A misplaced boundary can silently block client-side navigations, especially where the entry point varies by shared layout.

**Refresh vs revalidatePath — F4**

> After a mutation, you may want to refresh the current page to show the latest data. You can do this by calling `refresh` from `next/cache` in a Server Action.

**Cache Components — F11 (alasan ditolak)**

> To ensure client-side navigations are instant with Cache Components, export `unstable_instant` from the route.
>
> Using fetch with `options.cache`, `options.next.revalidate`, or `options.next.tags`, has no effect in Proxy.

---

## Catatan

Dokumentasi ini **versi-bundled** dengan Next.js 16.2.9 yang terpasang. Kalau dependency Next.js di-upgrade, baca ulang folder ini sebelum mengikuti rujukan di atas — API dan konvensi bisa berubah.

Ini sesuai instruksi di `AGENTS.md` project: *"Read the relevant guide in `node_modules/next/dist/docs/` before writing any code."*
