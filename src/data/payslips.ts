import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/infra/cache-tags";
import { prisma } from "@/lib/infra/prisma";

/** Payslip by id (untuk halaman cetak, tanpa tarik blob pdfDataUrl ke HTML RSC). */
export async function getPayslipById(id: string) {
  const payslip = await prisma.payslip.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      month: true,
      year: true,
      notes: true,
      pdfFileName: true,
      pdfMimeType: true,
      user: {
        select: {
          name: true,
          email: true,
          defaultStudio: { select: { name: true } },
        },
      },
    },
  });

  if (!payslip) return null;

  let hasPdf = Boolean(payslip.pdfMimeType || payslip.pdfFileName);
  if (!hasPdf) {
    const withBlob = await prisma.payslip.findFirst({
      where: { id, pdfDataUrl: { not: null } },
      select: { id: true },
    });
    hasPdf = Boolean(withBlob);
  }

  return { ...payslip, hasPdf };
}

/** Semua studio, terbaru dulu (manajemen studio super admin), cached. */
export async function getAllStudios() {
  const rows = await unstable_cache(
    async () =>
      prisma.studio.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ["all-studios"],
    { tags: [CACHE_TAGS.studios], revalidate: 1800 }
  )();

  return rows.map((row) => ({
    ...row,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  }));
}

/** Akun INACTIVE/ARCHIVED untuk restore. */
export async function getArchivedAccounts() {
  return prisma.user.findMany({
    where: {
      accountStatus: {
        in: ["INACTIVE", "ARCHIVED"],
      },
    },
    include: {
      defaultStudio: { select: { name: true } },
      internProfile: {
        select: {
          program: true,
          institution: true,
          endDate: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}
