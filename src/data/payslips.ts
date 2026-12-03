import "server-only";

import { prisma } from "@/lib/prisma";

/** Payslip by id (untuk halaman cetak). Otorisasi owner/super admin di caller. */
export async function getPayslipById(id: string) {
  return prisma.payslip.findUnique({
    where: { id },
    include: {
      user: {
        include: {
          defaultStudio: true,
        },
      },
    },
  });
}

/** Semua studio, terbaru dulu (manajemen studio super admin). */
export async function getAllStudios() {
  return prisma.studio.findMany({
    orderBy: { createdAt: "desc" },
  });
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
