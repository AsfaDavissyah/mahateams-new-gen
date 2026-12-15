"use server";

// Action reset PIN ke default (F4 §4 split dari actions.ts).

import { requireAnyRole, hashPin } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { revalidateRoles } from "@/lib/infra/revalidate";

export async function resetUserPinAction(userId: string) {
  try {
    const actor = await requireAnyRole(["SUPER_ADMIN", "ADMIN"]);

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, role: true, defaultStudioId: true },
    });

    if (!target || target.role === "SUPER_ADMIN") {
      throw new Error("User tidak ditemukan atau tidak dapat direset PIN-nya.");
    }

    if (actor.role !== "SUPER_ADMIN" && actor.defaultStudioId) {
      if (target.defaultStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan mereset PIN anggota dari studio Anda sendiri.");
      }
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          pinHash: hashPin("000000"),
          isPinSet: false,
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: userId,
          action: "USER_PIN_RESET_TO_DEFAULT",
          metadata: {
            userName: target.name,
          },
        },
      }),
    ]);

    revalidateRoles();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal mereset PIN." };
  }
}
