"use client";

type Props = {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
};

/** Shared pagination footer used by attendance logs and daily journals tables. */
export function LaporanPaginationFooter({ page, pageSize, totalCount, onPageChange }: Props) {
  if (totalCount <= pageSize) return null;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="flex flex-col gap-2 border-t border-zinc-100 px-4 py-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
      <span>
        Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, totalCount)} of {totalCount} records
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="rounded-md border border-zinc-200 px-2 py-1 disabled:opacity-50 dark:border-zinc-800"
        >
          Previous
        </button>
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Page {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="rounded-md border border-zinc-200 px-2 py-1 disabled:opacity-50 dark:border-zinc-800"
        >
          Next
        </button>
      </div>
    </div>
  );
}
