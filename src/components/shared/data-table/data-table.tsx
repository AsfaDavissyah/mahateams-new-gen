"use client";

import { EmptyState } from "@/components/shared/feedback/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/infra/utils";

export type DataTableColumn<T> = {
  header: React.ReactNode;
  /** Return konten sel; key fallback buat render teks polos. */
  cell: (row: T) => React.ReactNode;
  className?: string;
  /** class th/td untuk alignment dsb. */
  headClassName?: string;
};

/**
 * Shell tabel generik ringan (F5.4): header + rows + empty state.
 * Sengaja TIDAK punya sorting/paging/filter — 16 tabel punya kebutuhan beda;
 * kolom tetap didefinisikan di halaman masing-masing.
 */
export function DataTable<T>({
  columns,
  data,
  emptyTitle = "No data",
  emptyDescription,
  rowKey,
  className,
}: {
  columns: DataTableColumn<T>[];
  data: T[];
  emptyTitle?: string;
  emptyDescription?: string;
  rowKey: (row: T, index: number) => string;
  className?: string;
}) {
  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <Table className={className}>
      <TableHeader>
        <TableRow>
          {columns.map((col, i) => (
            <TableHead key={i} className={cn(col.headClassName, col.className)}>
              {col.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row, i) => (
          <TableRow key={rowKey(row, i)}>
            {columns.map((col, j) => (
              <TableCell key={j} className={col.className}>
                {col.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
