"use server";

import { prisma } from "@/lib/infra/prisma";
import { requireUser } from "@/lib/auth/auth";

export async function getMemberPayslips() {
  const user = await requireUser();

  return prisma.payslip.findMany({
    take: 120,
    where: {
      userId: user.id,
      status: "SENT",
    },
    select: {
      id: true,
      month: true,
      year: true,
      notes: true,
      pdfFileName: true,
      createdAt: true,
    },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });
}
