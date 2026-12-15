"use server";

// Action QR credential personal (F4 §4 split dari actions.ts).

import { redirect } from "next/navigation";
import { getDashboardPath, hashPassword, requireAnyRole } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { revalidateDashboard } from "@/lib/infra/revalidate";
import { createQrUid } from "./shared";

export async function createPersonalQrCredentialAction() {
  const currentUser = await requireAnyRole(["ADMIN", "MEMBER"]);

  const existingCredential = await prisma.qrCredential.findFirst({
    where: {
      userId: currentUser.id,
      status: "ACTIVE",
    },
    select: {
      id: true,
    },
  });

  const dashboardPath = getDashboardPath(currentUser.role);

  if (existingCredential) {
    redirect(dashboardPath);
  }

  const qrUid = createQrUid();

  await prisma.qrCredential.create({
    data: {
      userId: currentUser.id,
      qrUid,
      tokenHash: hashPassword(qrUid),
      createdById: currentUser.id,
    },
  });

  revalidateDashboard(currentUser.role, currentUser.id);
  redirect(`${dashboardPath}?success=qr-created`);
}
