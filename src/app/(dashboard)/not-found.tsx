import Link from "next/link";
import { FileQuestion } from "lucide-react";

/** 404 page rendered inside the dashboard shell when a resource is missing. */
export default function DashboardNotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
      <FileQuestion className="size-9 text-muted-foreground" />
      <h2 className="mt-4 text-lg font-semibold">Data tidak ditemukan</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        Halaman atau data yang Anda cari tidak ada atau sudah dihapus.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
