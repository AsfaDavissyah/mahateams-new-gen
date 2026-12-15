import "server-only";

import { getAttachmentRouteUrl, type AttachmentKind } from "@/lib/attendance/attachment-utils";
import { prisma } from "@/lib/infra/prisma";

/** Attach on-demand `/api/attachments/...` URLs without pulling base64 blobs in list queries. */
export async function attachUrls<T extends { id: string }>(
  kind: AttachmentKind,
  rows: T[]
): Promise<Array<T & { attachmentUrl: string | null }>> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const matching =
    kind === "request"
      ? await prisma.request.findMany({
          where: { id: { in: ids }, attachmentUrl: { not: null } },
          select: { id: true },
        })
      : kind === "correction"
        ? await prisma.attendanceCorrection.findMany({
            where: { id: { in: ids }, attachmentUrl: { not: null } },
            select: { id: true },
          })
        : await prisma.payslip.findMany({
            where: { id: { in: ids }, pdfDataUrl: { not: null } },
            select: { id: true },
          });

  const hasSet = new Set(matching.map((m) => m.id));
  return rows.map((row) => ({
    ...row,
    attachmentUrl: hasSet.has(row.id) ? getAttachmentRouteUrl(kind, row.id) : null,
  }));
}
